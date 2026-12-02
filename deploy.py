#!/usr/bin/env python3
"""MindFlowIO 一键部署脚本

日常用法：
  1. 手动把新笔记保存为 docs/<分类>/<笔记名>.md（或直接修改已有 .md）
  2. 运行：python3 deploy.py          （或双击「一键部署.command」）
  3. 可选：python3 deploy.py --dry-run （仅同步导航与统计，不提交推送）
  4. 可选：python3 deploy.py "自定义提交说明"
"""

from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / "docs"
MKDOCS_YML = ROOT / "mkdocs.yml"
INDEX_MD = DOCS / "index.md"
TOKEN_FILE = ROOT / "github_token.txt"
LEGACY_TOKEN_FILE = ROOT / ".github_token"
GITHUB_USER = "Wang-Taylor"
GITHUB_REPO = "mind-flow-notes"


def load_github_token() -> str | None:
    """从 github_token.txt（或 .github_token）文件读取 Token（忽略空行和 # 注释行）。"""
    for tf in (TOKEN_FILE, LEGACY_TOKEN_FILE):
        if tf.exists():
            for line in tf.read_text(encoding="utf-8").splitlines():
                s = line.strip()
                if s and not s.startswith("#"):
                    return s
    return None

# 默认分类显示顺序（如果 docs/ 下新建了其他分类文件夹，会自动追加到后面）
DEFAULT_CATEGORY_ORDER = [
    "人生周报",
    "人生成长",
    "健康生活",
    "经方医学",
    "历史社会",
    "哲学思考",
    "商业科技",
    "投资金融",
    "读书写作",
]

# 非笔记目录（跳过扫描）
IGNORE_DIRS = {"stylesheets", "javascripts", "assets", "images", "img", ".obsidian"}


def parse_existing_titles(yml_text: str) -> dict[str, str]:
    """保留 mkdocs.yml 中已手动整理好的导航显示标题，key 为相对路径（如 '哲学思考/2023.12.01 反脆弱.md'）。"""
    titles: dict[str, str] = {}
    for m in re.finditer(r"^\s{4}-\s+(.+?):\s+([^\n]+\.md)\s*$", yml_text, re.M):
        title = m.group(1).strip().strip('"').strip("'")
        rel_path = m.group(2).strip()
        titles[rel_path] = title
    return titles


def yaml_safe_title(title: str) -> str:
    """如果标题包含 YAML 特殊字符（如冒号），自动加双引号。"""
    if any(ch in title for ch in [":", "#", "[", "]", "{", "}", ","]):
        escaped = title.replace('"', '\\"')
        return f'"{escaped}"'
    return title


def scan_notes() -> tuple[list[tuple[str, list[Path]]], int]:
    """扫描 docs/ 下所有分类目录与 .md 文件。"""
    existing_dirs = [
        d.name
        for d in DOCS.iterdir()
        if d.is_dir() and not d.name.startswith(".") and d.name not in IGNORE_DIRS
    ]

    ordered_cats = [c for c in DEFAULT_CATEGORY_ORDER if c in existing_dirs]
    extra_cats = sorted(c for c in existing_dirs if c not in ordered_cats)
    all_cats = ordered_cats + extra_cats

    categories: list[tuple[str, list[Path]]] = []
    total = 0
    for cat in all_cats:
        md_files = sorted(
            (p for p in (DOCS / cat).glob("*.md") if not p.name.startswith(".")),
            key=lambda p: p.name,
        )
        if md_files:
            categories.append((cat, md_files))
            total += len(md_files)
    return categories, total


def update_mkdocs_nav(categories: list[tuple[str, list[Path]]]) -> tuple[list[str], list[str]]:
    """根据 docs/ 实际文件同步更新 mkdocs.yml 的 nav: 区块，返回 (新增列表, 移除列表)。"""
    yml_text = MKDOCS_YML.read_text(encoding="utf-8")
    existing_titles = parse_existing_titles(yml_text)

    nav_match = re.search(r"^nav:\s*\n", yml_text, re.M)
    if not nav_match:
        raise RuntimeError("未在 mkdocs.yml 中找到 nav: 配置段")

    current_paths: set[str] = set()
    new_lines = ["nav:", "  - 首页: index.md"]

    for cat, md_files in categories:
        new_lines.append(f"  - {cat}:")
        for md in md_files:
            rel = f"{cat}/{md.name}"
            current_paths.add(rel)
            title = existing_titles.get(rel, md.stem)
            new_lines.append(f"    - {yaml_safe_title(title)}: {rel}")

    added = sorted(current_paths - set(existing_titles.keys()))
    removed = sorted(set(existing_titles.keys()) - current_paths)

    updated_yml = yml_text[: nav_match.start()] + "\n".join(new_lines) + "\n"
    if updated_yml != yml_text:
        MKDOCS_YML.write_text(updated_yml, encoding="utf-8")

    return added, removed


def update_index_counts(categories: list[tuple[str, list[Path]]], total: int) -> None:
    """同步更新 docs/index.md 中的总篇数、专题数和各分类篇数。"""
    if not INDEX_MD.exists():
        return

    text = INDEX_MD.read_text(encoding="utf-8")
    cat_counts = {cat: len(files) for cat, files in categories}
    cat_total = len(categories)

    # 1. 顶部眉栏与专题副标题
    text = re.sub(
        r"共收录 \d+ 篇笔记 · \d+ 个专题",
        f"共收录 {total} 篇笔记 · {cat_total} 个专题",
        text,
    )
    text = re.sub(
        r"按主题系统浏览全部 \d+ 个分类",
        f"按主题系统浏览全部 {cat_total} 个分类",
        text,
    )

    # 2. 首屏数据概览
    stat_replacements = [
        ("篇读书与思考", total),
        ("个知识专题", cat_total),
        ("篇投资金融", cat_counts.get("投资金融", 0)),
        ("篇哲学思考", cat_counts.get("哲学思考", 0)),
        ("期人生周报", cat_counts.get("人生周报", 0)),
    ]
    for label, num in stat_replacements:
        text = re.sub(
            rf'(<div class="mf-stat__num">)\d+(</div>\s*<div class="mf-stat__label">{re.escape(label)}</div>)',
            rf"\g<1>{num}\g<2>",
            text,
        )

    # 3. 八大专题网格卡片上的篇数
    for cat, count in cat_counts.items():
        text = re.sub(
            rf'(<span class="mf-cat__title">{re.escape(cat)}</span>\s*<span class="mf-cat__count">)\d+( 篇</span>)',
            rf"\g<1>{count}\g<2>",
            text,
        )

    INDEX_MD.write_text(text, encoding="utf-8")


def run_git(args: list[str], check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", *args],
        cwd=ROOT,
        text=True,
        capture_output=True,
        check=check,
    )


def build_commit_message(custom_msg: str | None, added: list[str], status_output: str) -> str:
    if custom_msg:
        return custom_msg
    if added:
        names = [Path(p).stem for p in added[:3]]
        suffix = f" 等 {len(added)} 篇" if len(added) > 3 else ""
        return f"新增笔记：{'、'.join(names)}{suffix}"

    changed_md = [
        Path(line[3:].strip().strip('"')).stem
        for line in status_output.splitlines()
        if line.strip().endswith('.md"') or line.strip().endswith(".md")
    ]
    changed_md = [n for n in changed_md if n != "index"]
    if changed_md:
        names = changed_md[:3]
        suffix = f" 等 {len(changed_md)} 篇" if len(changed_md) > 3 else ""
        return f"更新笔记：{'、'.join(names)}{suffix}"
    return "更新网站内容与配置"


def main() -> None:
    args = sys.argv[1:]
    dry_run = "--dry-run" in args
    msg_args = [a for a in args if a != "--dry-run"]
    custom_msg = " ".join(msg_args).strip() or None

    print("📚 正在扫描 docs/ 目录下的 Markdown 笔记...")
    categories, total = scan_notes()
    added, removed = update_mkdocs_nav(categories)
    update_index_counts(categories, total)

    print(f"   共 {len(categories)} 个专题，{total} 篇笔记。")
    if added:
        print("   + 新增导航条目：")
        for p in added:
            print(f"     • {p}")
    if removed:
        print("   - 清理已删除条目：")
        for p in removed:
            print(f"     • {p}")

    status = run_git(["status", "--porcelain"]).stdout.strip()
    branch_status = run_git(["status", "-sb"], check=False).stdout.strip()
    has_unpushed = "ahead " in branch_status

    if not status and not has_unpushed:
        print("\n✅ 当前没有任何改动需要发布，网站已是最新状态。")
        return

    if status:
        print("\n📝 待发布改动：")
        for line in status.splitlines():
            print(f"   {line}")

        if dry_run:
            print("\n🔍 [dry-run] 已完成导航与统计同步，未执行 git 提交与推送。")
            return

        commit_msg = build_commit_message(custom_msg, added, status)
        print(f"\n🚀 正在提交并推送到 GitHub（{commit_msg}）...")

        run_git(["add", "."])
        commit_res = run_git(["commit", "-m", commit_msg], check=False)
        if commit_res.returncode != 0:
            print("❌ git commit 失败：")
            print(commit_res.stdout or commit_res.stderr)
            sys.exit(1)
    else:
        if dry_run:
            print("\n🔍 [dry-run] 本地已有待推送的提交，未执行推送。")
            return
        print("\n🚀 检测到本地已有提交尚未推送，正在推送到 GitHub...")

    # 从 .github_token 读取 Token，显式携带用户名并禁用钥匙串旧缓存
    token = load_github_token()
    if token:
        push_target = f"https://{GITHUB_USER}:{token}@github.com/{GITHUB_USER}/{GITHUB_REPO}.git"
    else:
        print(f"⚠️ 未在 {TOKEN_FILE} 中找到 Token，尝试使用默认 origin 推送...")
        push_target = "origin"

    # 强制使用 HTTP/1.1 + 大缓冲区，并绕过 macOS 钥匙串里的过期密码缓存
    push_res = subprocess.run(
        [
            "git",
            "-c",
            "credential.helper=",
            "-c",
            "http.version=HTTP/1.1",
            "-c",
            "http.postBuffer=524288000",
            "push",
            "--force",
            push_target,
            "main:main",
        ],
        cwd=ROOT,
    )
    if push_res.returncode != 0:
        print(f"\n❌ 推送失败！如果提示 Invalid username or token，请打开以下文件更新你的 GitHub Token：\n   {TOKEN_FILE}")
        sys.exit(push_res.returncode)

    print("\n🎉 发布成功！约 1～2 分钟后刷新 https://mindflowio.com/ 即可看到最新内容。")


if __name__ == "__main__":
    main()

#!/bin/zsh
cd "$(dirname "$0")"
python3 deploy.py
echo ""
read "?按回车键关闭窗口..."

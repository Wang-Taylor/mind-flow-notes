/**
 * 刘希彦伤寒论方证对应推理引擎（纯前端确定性规则模型）
 * 核心心法一：脉上阴阳寒热三分法（0-4 阴寒 / 4-6 居中 / 6-10 阳热 + 阴虚阳亢）
 * 核心心法二：无定法排证模型（取大局、类证法、势能解读、先表后里、三阳合病治从少阳）
 * 安全校验：十八反（附子反半夏）、阳热脉禁热药、阴证禁汗下、心悸失眠慎麻黄、急腹症转诊
 */

(function (global) {
  "use strict";

  const HERB_META = {
    炮附子: { nature: "大热", group: "hot", dose: "30g", prep: "水开先煎1小时" },
    干姜: { nature: "大热", group: "hot", dose: "10–15g", prep: "上限20g" },
    生姜: { nature: "大热", group: "hot", dose: "10g", prep: "阳热证禁" },
    桂枝: { nature: "热", group: "hot", dose: "10–15g", prep: "解表至少10g" },
    细辛: { nature: "热", group: "hot", dose: "3–6g", prep: "通孔窍/寒咳" },
    当归: { nature: "温", group: "hot", dose: "10–15g", prep: "热瘀禁用" },
    川芎: { nature: "温", group: "hot", dose: "10g", prep: "热瘀禁用" },
    藿香: { nature: "温", group: "hot", dose: "6–10g", prep: "化寒湿" },
    白豆蔻: { nature: "温", group: "hot", dose: "6–10g", prep: "化寒湿" },
    白芷: { nature: "温", group: "hot", dose: "10g", prep: "祛寒湿" },

    柴胡: { nature: "平", group: "neutral", dose: "20–30g", prep: "不限阴阳" },
    法半夏: { nature: "平", group: "neutral", dose: "15g", prep: "反附子" },
    白芍: { nature: "平", group: "neutral", dose: "15g", prep: "敛降/降亢" },
    炙甘草: { nature: "平", group: "neutral", dose: "10g", prep: "甘缓建中" },
    大枣: { nature: "平", group: "neutral", dose: "20–30g", prep: "补津液能量" },
    麻黄: { nature: "平", group: "neutral", dose: "6–10g", prep: "睡前禁服" },
    杏仁: { nature: "平", group: "neutral", dose: "15g", prep: "后下/宣肺" },
    桔梗: { nature: "平", group: "neutral", dose: "15g", prep: "宣肺止咳" },
    粉葛根: { nature: "平", group: "neutral", dose: "30–60g", prep: "补项背津液" },
    知母: { nature: "平", group: "neutral", dose: "15–20g", prep: "滋润清热" },
    粳米: { nature: "平", group: "neutral", dose: "30g", prep: "护胃生津" },
    西洋参: { nature: "平", group: "neutral", dose: "20–30g", prep: "温热/虚痞用" },
    红参: { nature: "平", group: "neutral", dose: "15–20g", prep: "阴寒/虚痞用" },
    党参: { nature: "平", group: "neutral", dose: "30g", prep: "至少30g起效" },
    白术: { nature: "平", group: "neutral", dose: "30g", prep: "运化里水" },
    苍术: { nature: "平", group: "neutral", dose: "15g", prep: "可与白术合用" },
    茯苓: { nature: "平", group: "neutral", dose: "30–45g", prep: "下行利水" },
    泽泻: { nature: "平", group: "neutral", dose: "15g", prep: "助茯苓利水" },
    五味子: { nature: "平", group: "neutral", dose: "6–10g", prep: "酸收/敛咳" },
    山萸肉: { nature: "平", group: "neutral", dose: "20g", prep: "酸收固元" },
    熟地黄: { nature: "平", group: "neutral", dose: "30–60g", prep: "滋阴降亢" },
    生地黄: { nature: "平", group: "neutral", dose: "15–30g", prep: "滋阴祛瘀" },
    阿胶: { nature: "平", group: "neutral", dose: "6–10g", prep: "打粉分冲" },
    麦冬: { nature: "平", group: "neutral", dose: "20–30g", prep: "滋阴降亢" },
    陈皮: { nature: "平", group: "neutral", dose: "10–15g", prep: "温和行气" },
    枳实: { nature: "平", group: "neutral", dose: "10–15g", prep: "破中下焦气" },
    厚朴: { nature: "平", group: "neutral", dose: "15–20g", prep: "下肠道气滞" },
    桃仁: { nature: "平", group: "neutral", dose: "15g", prep: "平性祛瘀排脓" },
    丹皮: { nature: "平", group: "neutral", dose: "15g", prep: "热瘀/肺肠痈" },
    三七: { nature: "平", group: "neutral", dose: "3–6g", prep: "热性瘀血(冲)" },
    薏苡仁: { nature: "平", group: "neutral", dose: "30–60g", prep: "排脓" },
    冬瓜子: { nature: "平", group: "neutral", dose: "20g", prep: "排脓" },
    败酱草: { nature: "平", group: "neutral", dose: "15–20g", prep: "治肠痈" },
    干鱼腥草: { nature: "平", group: "neutral", dose: "20g", prep: "肺痈肠痈" },
    生黄芪: { nature: "平", group: "neutral", dose: "15–20g", prep: "补表/黄汗" },

    生石膏: { nature: "寒", group: "cold", dose: "45–90g", prep: "清上热正法" },
    黄芩: { nature: "寒", group: "cold", dose: "10–15g", prep: "半表半里热结" },
    黄连: { nature: "寒", group: "cold", dose: "3–5g", prep: "降亢破痞(3g起步)" },
    酒大黄: { nature: "寒", group: "cold", dose: "10–15g", prep: "后下/10g+通便" },
    芒硝: { nature: "寒", group: "cold", dose: "3–10g", prep: "冲服/阴虚禁" },
    瓜蒌实: { nature: "寒", group: "cold", dose: "15g", prep: "苦寒破胸结" },
    滑石: { nature: "微寒", group: "cold", dose: "15–20g", prep: "利尿清湿热" },
    芦根: { nature: "微寒", group: "cold", dose: "15g", prep: "清肺排脓" }
  };

  const HOT_HERBS = new Set(["炮附子", "干姜", "生姜", "桂枝", "细辛", "当归", "川芎", "藿香", "白豆蔻", "白芷"]);

  const PULSE_OPTIONS = [
    { id: "xi", label: "细脉（津液少）" },
    { id: "ruo", label: "弱 / 微细脉" },
    { id: "huan", label: "缓脉（充实度缓）" },
    { id: "xian", label: "弦脉（绷紧/主饮瘀）" },
    { id: "jin", label: "紧 / 硬脉" },
    { id: "hua", label: "滑脉（鼓荡有热）" },
    { id: "shuo", label: "数脉（跳动快）" },
    { id: "shengda", label: "盛大 / 有力脉" },
    { id: "cunda_chiruo", label: "寸脉大、尺脉弱" },
    { id: "xuda", label: "虚大脉（血少有热）" },
    { id: "zhi", label: "滞 / 涩脉" },
    { id: "liuchang", label: "流畅 / 回弹好" }
  ];

  const SYMPTOM_GROUPS = [
    {
      id: "exterior",
      title: "表位（太阳 / 少阴）",
      sub: "汗法与体表・腰背・小便类表",
      items: [
        { id: "fever", label: "发热" },
        { id: "chills", label: "怕冷 / 恶寒" },
        { id: "aversion_wind", label: "怕风 / 恶风", key: true },
        { id: "sweating", label: "汗出 / 多汗" },
        { id: "no_sweat", label: "无汗 / 汗少" },
        { id: "body_ache", label: "体痛 / 头痛 / 腰背痛" },
        { id: "stiff_neck", label: "项背强几几" },
        { id: "nasal", label: "鼻塞 / 流涕 / 喷嚏" },
        { id: "skin_rash", label: "皮肤痒 / 疹子 / 带状疱疹" },
        { id: "dayumei", label: "但欲寐（想睡睡不着）", key: true },
        { id: "chronic_sweat_urine", label: "无外感汗多 / 夜尿频多" }
      ]
    },
    {
      id: "half",
      title: "半表半里与上亢（少阳 / 厥阴）",
      sub: "内黏膜系统・情志・上盛下虚",
      items: [
        { id: "bitter_mouth", label: "口苦（直定少阳）", key: true },
        { id: "dry_throat", label: "咽干 / 咽痛" },
        { id: "eye_discomfort", label: "眼干 / 眼痒 / 眼胀 / 目眩" },
        { id: "alt_chills_fever", label: "往来寒热（忽冷忽热）", key: true },
        { id: "rib_pain", label: "胁痛（腋下痛）", key: true },
        { id: "chest_full", label: "胸满 / 胸闷" },
        { id: "irritable", label: "心烦 / 情志波动 / 嘿嘿" },
        { id: "shangkang", label: "头晕头胀 / 气逆 / 失眠难入睡" },
        { id: "oral_ulcer", label: "口腔溃疡 / 牙痛 / 上火" },
        { id: "jueyin_classic", label: "消渴 / 气上撞心 / 饥不欲食", key: true }
      ]
    },
    {
      id: "interior",
      title: "里位与中下焦（阳明 / 太阴）",
      sub: "下法・中轴脾胃・温中扶阳",
      items: [
        { id: "constipation_mild", label: "便秘（轻度或不难受）" },
        { id: "constipation_severe", label: "便秘重 / 腹胀痛 / 便恶臭", key: true },
        { id: "abd_pain_press", label: "腹痛 / 心下痞（按之痛）" },
        { id: "abd_pain_nopress", label: "腹痛（不按则痛 / 硬满）", key: true },
        { id: "xinxiapi", label: "心下痞 / 胃胀 / 进食减轻" },
        { id: "nausea_vomit", label: "恶心 / 喜呕 / 胃口不好" },
        { id: "diarrhea_cold", label: "腹泻 / 便溏（不恶臭）" },
        { id: "diarrhea_hot", label: "热性腹泻（恶臭急迫）", key: true },
        { id: "thirst_drink", label: "口渴饮多 / 怕热" },
        { id: "sleepy", label: "多眠睡 / 午后犯困 / 说梦话磨牙" },
        { id: "sini", label: "四逆（手脚冷过肘膝）", key: true },
        { id: "lower_weak", label: "腰膝酸软 / 腿沉（下虚）" }
      ]
    },
    {
      id: "lung",
      title: "肺淤与咳嗽",
      sub: "寒咳 vs 热咳 vs 居中宣肺",
      items: [
        { id: "cough", label: "咳嗽 / 干咳" },
        { id: "back_cold_palm", label: "后背发凉（如掌大）", key: true },
        { id: "asthma", label: "气喘 / 咳喘" }
      ]
    },
    {
      id: "stagnation",
      title: "五大淤堵加减与安全红线",
      sub: "主方框架上随证加味与风险拦截",
      items: [
        { id: "qizhi", label: "气滞（叹气 / 胃腹胀 / 屁多）" },
        { id: "shi_cold", label: "寒湿（身重懒动 / 湿冷）" },
        { id: "shi_hot", label: "湿热（苔腻油光 / 小便涩少）" },
        { id: "shuiyin", label: "中焦水饮（胃水响 / 渴不欲饮）" },
        { id: "yongnong_lung", label: "肺痈（咳吐浊脓 / 胸痛）" },
        { id: "yongnong_gut", label: "肠痈（便黏脓血 / 脚气）" },
        { id: "yuxue", label: "瘀血（肌肤甲错 / 面黯 / 黑便）" },
        { id: "palpitation", label: "心悸 / 早搏 / 严重失眠（红线）", danger: true },
        { id: "rlq_pain", label: "右下腹刺痛（急腹症红线）", danger: true }
      ]
    }
  ];

  const PRESETS = [
    {
      id: "taiyang_zhongfeng",
      name: "案例1 · 太阳中风（桂枝汤）",
      state: {
        pulseScore: 5.0,
        pulseTags: ["huan", "xi"],
        isAcuteExterior: true,
        tongueBody: "normal",
        tongueColor: "normal",
        tongueCoat: "normal",
        symptoms: ["fever", "body_ache", "nausea_vomit", "sweating", "aversion_wind", "nasal"]
      }
    },
    {
      id: "sanyang_shaoyang",
      name: "案例2 · 三阳合病治从少阳",
      state: {
        pulseScore: 5.0,
        pulseTags: ["xian"],
        isAcuteExterior: false,
        tongueBody: "normal",
        tongueColor: "normal",
        tongueCoat: "normal",
        symptoms: ["bitter_mouth", "rib_pain", "chest_full", "xinxiapi", "nasal", "no_sweat", "constipation_mild", "cough"]
      }
    },
    {
      id: "yangming_heat",
      name: "案例3 · 阳热脉带状疱疹（麻杏石甘/白虎）",
      state: {
        pulseScore: 7.5,
        pulseTags: ["xian", "hua"],
        isAcuteExterior: true,
        tongueBody: "full_rough",
        tongueColor: "bright_red",
        tongueCoat: "normal",
        symptoms: ["chills", "skin_rash", "sweating", "thirst_drink"]
      }
    },
    {
      id: "jueyin_case",
      name: "案例4 · 厥阴上实下虚（十八反校验）",
      state: {
        pulseScore: 3.0,
        pulseTags: ["xi", "ruo", "cunda_chiruo"],
        isAcuteExterior: false,
        tongueBody: "tender_loose",
        tongueColor: "pale",
        tongueCoat: "normal",
        symptoms: ["shangkang", "bitter_mouth", "lower_weak", "qizhi", "shuiyin", "yuxue", "palpitation"]
      }
    }
  ];

  function makeHerb(name, customDose, customPrep) {
    const base = HERB_META[name] || { nature: "平", group: "neutral", dose: "10–15g", prep: "" };
    return {
      name,
      nature: base.nature,
      group: base.group,
      dose: customDose || base.dose,
      prep: customPrep !== undefined ? customPrep : base.prep
    };
  }

  function infer(input) {
    const pulseScore = Number(input.pulseScore);
    const pulseSet = new Set(input.pulseTags || []);
    const symSet = new Set(input.symptoms || []);
    const isAcute = Boolean(input.isAcuteExterior);
    const tongueBody = input.tongueBody || "normal";
    const tongueColor = input.tongueColor || "normal";
    const tongueCoat = input.tongueCoat || "normal";

    const hasP = (k) => pulseSet.has(k);
    const hasS = (k) => symSet.has(k);

    const reasoning = [];
    const alerts = [];

    // 0. 急腹症最高红线
    if (hasS("rlq_pain")) {
      alerts.push({
        level: "danger",
        title: "急腹症高危红线（右下腹刺痛）",
        text: "右下腹刺痛须高度警惕急性阑尾炎、肠梗阻等外科急腹症，切勿自行服药延误，请立即前往西医急诊排查！"
      });
    }

    // 1. 脉上阴阳寒热三分法 + 居中脉四维判准 + 舌诊佐证
    let adjustedScore = pulseScore;
    if (pulseScore >= 4 && pulseScore <= 6) {
      if (hasP("liuchang")) {
        adjustedScore += 0.4;
        reasoning.push("居中脉流畅/回弹好 → 往上微调打分。");
      }
      if (hasP("hua")) {
        adjustedScore += 0.5;
        reasoning.push("脉滑（鼓荡如盘走珠，主热） → 往上打分。");
      }
      if (hasP("xian") || hasP("jin") || hasP("zhi")) {
        adjustedScore -= 0.4;
        reasoning.push("脉弦/紧/硬/滞（属虚或瘀堵范畴） → 往下微调打分。");
      }
      if (tongueBody === "full_rough" || tongueColor === "bright_red") {
        adjustedScore += 0.4;
        reasoning.push("舌质饱满粗糙或舌色明亮鲜红 → 佐证偏热偏实。");
      } else if (tongueBody === "tender_loose" || tongueColor === "pale" || tongueCoat === "peeled_cracked") {
        adjustedScore -= 0.4;
        reasoning.push("舌质稀松嫩滑、色淡白或苔斑驳裂痕 → 佐证偏津液虚/气血亏虚。");
      }
    }

    if (hasP("shuo") && isAcute) {
      reasoning.push("急性外感假热脉规则生效：外感脉快属常态，快不作数，以脉力度与充实度定寒热。");
    }

    const jinyeDeficient =
      hasP("xi") ||
      hasP("huan") ||
      hasP("ruo") ||
      hasS("aversion_wind") ||
      hasS("sweating") ||
      hasS("palpitation") ||
      tongueBody === "tender_loose" ||
      tongueCoat === "peeled_cracked";

    // 判定三分法归属
    let zone = "neutral";
    let zoneLabel = "居中脉（可寒热并用）";
    let zonePillClass = "jf-zone-pill--neutral";

    if (adjustedScore < 4.0 || (hasP("ruo") && pulseScore <= 4.0)) {
      zone = "yin";
      zoneLabel = "阴寒证（0–4分・扶阳为主）";
      zonePillClass = "jf-zone-pill--yin";
    } else if (
      adjustedScore > 6.0 ||
      hasP("shengda") ||
      (hasP("hua") && pulseScore >= 5.5 && !hasP("xi") && !hasP("ruo"))
    ) {
      zone = "yang";
      zoneLabel = "阳热证（6–10分・禁热药慎滋补）";
      zonePillClass = "jf-zone-pill--yang";
    } else {
      if (adjustedScore >= 5.4) {
        zoneLabel = "居中偏热（按阳热趋势把关）";
      } else if (adjustedScore <= 4.6 || jinyeDeficient) {
        zoneLabel = "居中偏津液虚（可寒热并用）";
      }
    }

    // 能量失衡判定
    const imbalances = [];
    const hasUpperHeatOrKang = hasS("shangkang") || hasS("oral_ulcer") || hasS("dry_throat") || hasS("irritable") || hasS("jueyin_classic");
    const hasLowerWeak = hasS("lower_weak") || hasS("nausea_vomit") || hasS("sini") || hasS("diarrhea_cold");
    const isUpperExcessLowerDeficient = hasP("cunda_chiruo") || (hasUpperHeatOrKang && hasLowerWeak);

    if (isUpperExcessLowerDeficient) {
      imbalances.push("上盛下虚");
    }
    if (hasS("chronic_sweat_urine")) {
      imbalances.push("整体涣散");
    }

    const isYinxuYangkang =
      (hasP("xuda") ||
        (hasP("xi") && hasP("shuo") && !isAcute) ||
        (hasP("cunda_chiruo") && pulseScore >= 3.5 && pulseScore <= 5.5 && !hasS("bitter_mouth") && !hasS("sini")) ||
        (hasS("chronic_sweat_urine") && jinyeDeficient && zone !== "yang")) &&
      zone !== "yang";

    if (isYinxuYangkang) {
      imbalances.push("阴虚阳亢");
    }
    if (zone === "yin" && tongueBody === "full_rough") {
      imbalances.push("脉虚舌实（寒热夹杂不平衡）");
    }

    if (hasP("zhi")) {
      alerts.push({
        level: "info",
        title: "脉象滞/涩提示",
        text: "滞脉主瘀堵与津血透支；若为典型涩脉（如轻刀刮竹、锋利尖锐感）或见沙沙/气泡/抖动感，须重视体检排查结节或占位性病变。"
      });
    }

    // 如果尚未勾选任何症状，仅输出脉舌三分法指导
    if (symSet.size === 0) {
      return {
        empty: true,
        zone,
        zoneLabel,
        zonePillClass,
        adjustedScore: Number(adjustedScore.toFixed(1)),
        imbalances,
        alerts,
        reasoning
      };
    }

    // 2. 无定法排证模型：计算表 / 半表半里 / 里 排病渠道权重
    let extScore = 0;
    let halfScore = 0;
    let intScore = 0;

    if (hasS("fever")) extScore += 2;
    if (hasS("chills")) extScore += 2;
    if (hasS("aversion_wind")) extScore += 3;
    if (hasS("sweating")) extScore += 2;
    if (hasS("no_sweat")) extScore += 2.5;
    if (hasS("body_ache")) extScore += 2;
    if (hasS("stiff_neck")) extScore += 3;
    if (hasS("nasal")) extScore += 2;
    if (hasS("skin_rash")) extScore += 2.5;
    if (hasS("dayumei")) extScore += 3;
    if (hasS("chronic_sweat_urine")) extScore += 1.5;

    if (hasS("bitter_mouth")) halfScore += 5; // 口苦直接辨证少阳
    if (hasS("alt_chills_fever")) halfScore += 3.5;
    if (hasS("rib_pain")) halfScore += 3.5;
    if (hasS("eye_discomfort")) halfScore += 2.5;
    if (hasS("dry_throat")) halfScore += 2;
    if (hasS("chest_full")) halfScore += 1.5;
    if (hasS("irritable")) halfScore += 2;
    if (hasS("shangkang")) halfScore += 2;
    if (hasS("oral_ulcer")) halfScore += 2;
    if (hasS("jueyin_classic")) halfScore += 4.5;

    if (hasS("constipation_mild")) intScore += 2;
    if (hasS("constipation_severe")) intScore += 5.5;
    if (hasS("abd_pain_press")) intScore += 3;
    if (hasS("abd_pain_nopress")) intScore += 5;
    if (hasS("xinxiapi")) intScore += 3;
    if (hasS("nausea_vomit")) intScore += 2.5;
    if (hasS("diarrhea_cold")) intScore += 3.5;
    if (hasS("diarrhea_hot")) intScore += 4.5;
    if (hasS("thirst_drink")) intScore += 2.5;
    if (hasS("sleepy")) intScore += 2;
    if (hasS("sini")) intScore += 5.5;
    if (hasS("lower_weak")) intScore += 1.5;

    // 胃弱 + 上热/心烦 → 少阳/中轴权重加成
    if (hasS("nausea_vomit") && (hasS("dry_throat") || hasS("irritable") || hasS("oral_ulcer"))) {
      halfScore += 2.5;
      reasoning.push("胃弱（恶心/纳差）合并上热（咽干/心烦/口腔溃疡） → 合参指向半表半里或中轴寒热夹杂。");
    }

    const totalChan = Math.max(extScore + halfScore + intScore, 1);
    const channelPct = {
      ext: Math.round((extScore / totalChan) * 100),
      half: Math.round((halfScore / totalChan) * 100),
      int: Math.round((intScore / totalChan) * 100)
    };

    const isThreeYangCombined = extScore >= 2 && halfScore >= 2 && intScore >= 2;
    const isExtIntCombined = extScore >= 2 && intScore >= 2 && halfScore < 2;
    const hasSevereInterior = hasS("constipation_severe") || hasS("abd_pain_nopress") || hasS("diarrhea_hot");

    // 3. 取大局 & 经方推演
    let bigPicture = "";
    let meridian = "";
    let formulaName = "";
    let formulaDesc = "";
    let herbs = [];

    if (zone === "yin") {
      // ========== 阴寒证（0-4分） ==========
      reasoning.push("第一步定阴阳：脉属阴寒（0–4分），气血不足、人体消极排病，用药以扶阳为主（炮附子、干姜），严守「阴证不可汗、不可下」。");

      const hasChaihuCore = hasS("bitter_mouth") || hasS("rib_pain") || hasS("alt_chills_fever") || isThreeYangCombined;
      const hasHalfOrMixed =
        hasChaihuCore ||
        hasS("jueyin_classic") ||
        isUpperExcessLowerDeficient ||
        (zone === "yin" && tongueBody === "full_rough") ||
        (halfScore >= extScore && halfScore >= intScore && halfScore > 0);

      if (hasS("sini") && !hasHalfOrMixed) {
        meridian = "太阴病（里・阴）";
        bigPicture = "里阴虚寒（四逆冷过肘膝）";
        formulaName = "四逆汤";
        formulaDesc = "温胃扶阳、救里焦之寒；阴证腹痛加白芍，虚痞重用红参。";
        herbs = [makeHerb("炮附子", "30g"), makeHerb("干姜", "15g"), makeHerb("炙甘草", "10g")];
        if (hasS("abd_pain_press") || hasS("abd_pain_nopress")) herbs.push(makeHerb("白芍", "15g", "阴证腹痛"));
        if (hasS("xinxiapi") || hasS("nausea_vomit")) herbs.push(makeHerb("红参", "15–20g", "阴脉虚痞用参"));
      } else if (hasHalfOrMixed) {
        meridian = "厥阴病（半表半里・阴，上热下寒）";
        if (hasChaihuCore) {
          bigPicture = "半表半里排病渠道 + 阴脉能量虚（厥阴柴胡思路）";
          formulaName = "小柴胡汤去半夏加炮附子";
          formulaDesc = "柴胡平性不限阴阳，仍走半表半里渠道；因脉阴故加炮附子扶阳、干姜温中，并依十八反严格去半夏。";
          herbs = [
            makeHerb("柴胡", "20–30g"),
            makeHerb("炮附子", "30g"),
            makeHerb("干姜", "10–15g"),
            makeHerb("黄芩", "10g"),
            makeHerb("白芍", "15g", "敛津液/降亢"),
            makeHerb("红参", "15–20g", "阴脉补气/虚痞"),
            makeHerb("炙甘草", "10g"),
            makeHerb("大枣", "30g")
          ];
          if (hasS("shangkang") || hasS("oral_ulcer")) {
            herbs.push(makeHerb("黄连", "3g", "少佐降上亢"));
          }
          reasoning.push("有典型少阳/三阳合病证但脉属阴寒 → 按厥阴思路「小柴胡去半夏加炮附子」，兼顾十八反规避。");
        } else if (hasS("jueyin_classic")) {
          bigPicture = "典型厥阴证（阴证 + 上亢）";
          formulaName = "通脉四逆汤加减（现代代猪胆汁）";
          formulaDesc = "炮附子干姜扶下焦之阳，以白芍、生地、轻剂黄连（3g内）替代猪胆汁降上亢。";
          herbs = [
            makeHerb("炮附子", "30g"),
            makeHerb("干姜", "10–15g"),
            makeHerb("炙甘草", "10g"),
            makeHerb("白芍", "15g"),
            makeHerb("生地黄", "15g"),
            makeHerb("黄连", "3g", "3g以内降上亢")
          ];
        } else {
          bigPicture = "上实下虚 / 寒热夹杂偏阴（无典型柴胡证）";
          formulaName = "半夏泻心汤去半夏加炮附子";
          formulaDesc = "大局为上亢下虚、寒热夹杂偏阴，无典型柴胡证故不强用柴胡（防助亢），以附子干姜扶阳配少量芩连降上热，并严格去半夏避十八反。";
          herbs = [
            makeHerb("炮附子", "30g"),
            makeHerb("干姜", "6–10g", "亢甚减量"),
            makeHerb("黄芩", "10–15g"),
            makeHerb("黄连", "3–5g"),
            makeHerb("西洋参", "20g", "或红参15g"),
            makeHerb("炙甘草", "10g"),
            makeHerb("大枣", "30g")
          ];
          if (hasS("chronic_sweat_urine") || hasP("cunda_chiruo")) {
            herbs.push(makeHerb("熟地黄", "30g", "佐以滋阴降亢"));
          }
        }
      } else if (extScore >= intScore) {
        meridian = "少阴病（表・阴）";
        if (hasS("sweating") || hasS("aversion_wind") || hasS("palpitation") || hasS("chronic_sweat_urine") || jinyeDeficient) {
          bigPicture = "表阴能量虚・津液偏少（不可发汗）";
          formulaName = "桂枝加炮附子汤";
          formulaDesc = "往表排病而见阴脉/汗出恶风，非热证汗多用炮附子止汗极速，严守阴证不可汗。";
          herbs = [
            makeHerb("炮附子", "15–30g"),
            makeHerb("桂枝", "10–15g"),
            makeHerb("白芍", "15g"),
            makeHerb("干姜", "10g"),
            makeHerb("炙甘草", "10–15g"),
            makeHerb("大枣", "30g")
          ];
        } else if (hasS("body_ache") || hasS("cough") || hasS("asthma")) {
          bigPicture = "表阴无汗兼头身痛或咳喘";
          formulaName = "麻黄附子细辛汤";
          formulaDesc = "炮附子扶阳，麻黄微开毛孔，细辛疏通孔窍（顽固头痛/寒喘适用）。注意麻黄桂枝不同用。";
          herbs = [makeHerb("炮附子", "20–30g"), makeHerb("麻黄", "6g"), makeHerb("细辛", "3–6g"), makeHerb("炙甘草", "10g")];
        } else {
          bigPicture = "少阴表阴证（脉微细、但欲寐）";
          formulaName = "麻黄附子甘草汤";
          formulaDesc = "扶阳微散表郁，严禁麻黄与桂枝同用发大汗。";
          herbs = [makeHerb("炮附子", "20–30g"), makeHerb("麻黄", "6g"), makeHerb("炙甘草", "10g")];
        }
      } else {
        meridian = "太阴病（里・阴）";
        bigPicture = "中下焦虚寒（脉阴里证）";
        formulaName = "四逆汤加减";
        formulaDesc = "脉阴里证禁用寒凉攻下，先以干姜温胃、炮附子温全身、参草补中轴。";
        herbs = [makeHerb("炮附子", "30g"), makeHerb("干姜", "10–15g"), makeHerb("炙甘草", "10g"), makeHerb("红参", "15g")];
        if (hasS("abd_pain_press") || hasS("abd_pain_nopress")) herbs.push(makeHerb("白芍", "15g", "阴证腹痛"));
      }
    } else if (isYinxuYangkang && !hasSevereInterior && !hasS("bitter_mouth") && !isAcute) {
      // ========== 阴虚阳亢 / 整体涣散专项 ==========
      meridian = "能量失衡（阴虚阳亢 / 整体涣散）";
      if (hasS("chronic_sweat_urine")) {
        bigPicture = "津液亏虚 + 整体涣散（汗多/夜尿多无外感）";
        formulaName = "酸收滋阴降亢方（熟地山萸肉白芍方向）";
        formulaDesc = "慢性无外感汗多尿多解读为上亢涣散，以酸收（山萸肉/五味子）配滋阴（熟地/阿胶）与白芍降亢。";
        herbs = [
          makeHerb("熟地黄", "30–60g"),
          makeHerb("山萸肉", "20g"),
          makeHerb("白芍", "15–30g"),
          makeHerb("五味子", "6–10g"),
          makeHerb("阿胶", "6–10g")
        ];
      } else {
        bigPicture = "阴虚阳亢（细数脉/虚大脉・血少热亢）";
        formulaName = "滋阴降亢方（黄连阿胶鸡子黄汤思路）";
        formulaDesc = "气血亏虚而状态亢盛，熟地/阿胶滋阴，白芍/黄连降亢；临床阿胶尤为好用，亢甚加黄连。";
        herbs = [
          makeHerb("熟地黄", "30g"),
          makeHerb("阿胶", "6–10g"),
          makeHerb("白芍", "15–30g"),
          makeHerb("黄连", "3–5g"),
          makeHerb("麦冬", "20g")
        ];
      }
      reasoning.push("能量失衡判定：津液亏虚同时伴上亢/细数/虚大表现，归属阴虚阳亢或整体涣散，治以滋阴降亢/酸收。");
    } else if (zone === "yang") {
      // ========== 阳热证（6-10分） ==========
      reasoning.push("第一步定阴阳：脉属阳热（6–10分），积极排病。铁律：阳热证禁热药（桂枝、生姜、干姜等），慎用滋补药（地黄、阿胶）。");

      if (hasSevereInterior || (intScore > extScore && intScore > halfScore && (hasS("constipation_mild") || tongueCoat === "thick_greasy"))) {
        if (hasS("bitter_mouth") || hasS("rib_pain") || hasS("alt_chills_fever")) {
          meridian = "少阳阳明合病（阳热）";
          bigPicture = "大局在里热便秘兼少阳枢机不利";
          formulaName = "大柴胡汤去生姜加芒硝";
          formulaDesc = "阳热脉禁生姜热药，以柴胡黄芩疏通半表半里，大黄芒硝枳实急清阳明里热。";
          herbs = [
            makeHerb("柴胡", "20g"),
            makeHerb("黄芩", "15g"),
            makeHerb("法半夏", "15g"),
            makeHerb("白芍", "15g"),
            makeHerb("枳实", "15g"),
            makeHerb("酒大黄", "10–15g"),
            makeHerb("芒硝", "6–10g"),
            makeHerb("大枣", "20g")
          ];
        } else if (hasS("abd_pain_press") && hasS("xinxiapi") && !hasS("constipation_severe")) {
          meridian = "阳明病（阳热实痞）";
          bigPicture = "心下热结痞硬、按之痛（阳热脉）";
          formulaName = "小陷胸汤";
          formulaDesc = "阳热脉见心下痞结按之痛，黄连破热结，瓜蒌苦寒疏散，半夏降逆。非阳热脉禁用。";
          herbs = [makeHerb("黄连", "5–7g"), makeHerb("法半夏", "15g"), makeHerb("瓜蒌实", "15–20g")];
        } else if (hasS("nausea_vomit") || hasS("xinxiapi")) {
          meridian = "阳明病（里・阳）";
          bigPicture = "阳明里热兼胃部不适（缓护胃气）";
          formulaName = "调胃承气汤";
          formulaDesc = "大黄芒硝清肠胃燥热，配炙甘草「甘以缓之」，兼胃痛/胃弱时较大小承气更稳妥。";
          herbs = [makeHerb("酒大黄", "10–15g"), makeHerb("芒硝", "6g"), makeHerb("炙甘草", "10g")];
        } else if (hasS("abd_pain_nopress") || (hasS("constipation_severe") && hasP("shengda"))) {
          meridian = "阳明病（里・阳・腑实重证）";
          bigPicture = "阳明腑实燥结（盛大阳热脉）";
          formulaName = "大承气汤";
          formulaDesc = "大黄泻实、芒硝散坚结、枳实破气、厚朴下气。若初试攻下亦可先以小承气汤探路。";
          herbs = [makeHerb("酒大黄", "10–15g"), makeHerb("芒硝", "6–10g"), makeHerb("厚朴", "20g"), makeHerb("枳实", "15g")];
        } else {
          meridian = "阳明病（里・阳）";
          bigPicture = "阳明里热肠胃不净";
          formulaName = "小承气汤";
          formulaDesc = "阳热脉见里热便秘或热性腹泻，以大黄、枳实、厚朴荡涤肠胃实热。";
          herbs = [makeHerb("酒大黄", "10g"), makeHerb("厚朴", "15–20g"), makeHerb("枳实", "10–15g")];
        }
      } else if (halfScore >= extScore && halfScore >= 2.5) {
        meridian = "少阳病（阳热脉变法）";
        bigPicture = "大局在半表半里，兼阳热上亢";
        formulaName = "小柴胡汤去生姜加生石膏、黄连";
        formulaDesc = "阳热脉严禁生姜热药！以柴胡黄芩疏通半表半里，生石膏大剂清上热降亢，黄连协降心烦痞满。";
        herbs = [
          makeHerb("柴胡", "20g"),
          makeHerb("黄芩", "15g"),
          makeHerb("法半夏", "15g", "可用可不用"),
          makeHerb("生石膏", "45–90g"),
          makeHerb("黄连", "5–7g"),
          makeHerb("炙甘草", "10g"),
          makeHerb("大枣", "20g")
        ];
        if (hasS("body_ache") || hasS("stiff_neck")) {
          herbs.push(makeHerb("粉葛根", "30g", "兼表紧补津液"), makeHerb("白芍", "10–15g"));
        }
      } else if (hasS("thirst_drink") || (hasS("sweating") && (hasS("fever") || hasS("skin_rash"))) || hasS("shangkang")) {
        meridian = "阳明温病 / 阳热津虚";
        bigPicture = "阳热炽盛・急性缺津液";
        formulaName = "白虎汤";
        formulaDesc = "阳热脉见大热大汗、口渴饮多或高热心悸头晕，非整体缺水而是温度过高致急性津虚，生石膏大剂直折热势。";
        herbs = [makeHerb("生石膏", "60–90g"), makeHerb("知母", "15–20g"), makeHerb("炙甘草", "10g"), makeHerb("粳米", "30g")];
        if (hasS("nausea_vomit") || hasS("xinxiapi")) {
          herbs.push(makeHerb("西洋参", "15–20g", "不热的建中药"), makeHerb("白术", "15–30g", "不热的建中药"));
        }
      } else {
        meridian = "太阳阳明合病（表兼肺热/温病）";
        bigPicture = "阳热脉表证 / 热咳";
        formulaName = "麻杏石甘汤（热咳加桔梗）";
        formulaDesc = "阳热滑脉见表郁、带状疱疹或热咳，禁用桂枝生姜，以生石膏清热配麻杏桔梗宣肺透表。";
        herbs = [makeHerb("麻黄", "6–10g"), makeHerb("杏仁", "15g"), makeHerb("生石膏", "45–60g"), makeHerb("炙甘草", "10g")];
        if (hasS("cough") || hasS("asthma")) herbs.push(makeHerb("桔梗", "15g"));
      }
    } else {
      // ========== 居中脉（4-6分，可寒热并用） ==========
      reasoning.push("第一步定阴阳：脉属居中（4–6分），可寒热并用，重点依「无定法排证模型」取大局定渠道。");

      const hasShaoyangCore =
        hasS("bitter_mouth") || hasS("rib_pain") || hasS("alt_chills_fever") || hasS("eye_discomfort") || hasS("irritable");
      const hasXiexinCore =
        hasS("xinxiapi") || hasS("oral_ulcer") || hasS("diarrhea_cold") || (hasS("nausea_vomit") && (hasS("shangkang") || hasS("dry_throat")));

      if (isThreeYangCombined) {
        if (hasSevereInterior) {
          meridian = "三阳合病（大局在里便秘）";
          bigPicture = "表半里俱见，但里实便秘为第一大局";
          formulaName = "大柴胡汤";
          formulaDesc = "虽三阳合病，但便秘里证突出为第一大局，先以大柴胡汤通里和少阳。";
          herbs = [
            makeHerb("柴胡", "20g"),
            makeHerb("黄芩", "15g"),
            makeHerb("法半夏", "15g"),
            makeHerb("生姜", "10g"),
            makeHerb("白芍", "15g"),
            makeHerb("枳实", "10–15g"),
            makeHerb("酒大黄", "10g"),
            makeHerb("大枣", "20g")
          ];
          reasoning.push("三阳合病取大局：便秘里证严重，优先大柴胡汤。");
        } else {
          meridian = "三阳合病（治从少阳）";
          bigPicture = "表、半、里并见且无压倒性单一大局 → 治从少阳";
          formulaName = hasS("sweating") && hasS("body_ache") ? "柴胡桂枝各半汤" : "小柴胡汤加减";
          formulaDesc = "三阳合病无明显大局时治从少阳；小柴胡汤着眼全身且涵盖胃弱。";
          herbs = [
            makeHerb("柴胡", "20g"),
            makeHerb("黄芩", "15g"),
            makeHerb("法半夏", "15g"),
            makeHerb("生姜", "10g"),
            makeHerb("党参", "30g", "或西洋参20g"),
            makeHerb("炙甘草", "10g"),
            makeHerb("大枣", "20g")
          ];
          if (hasS("sweating") && hasS("body_ache")) {
            herbs.push(makeHerb("桂枝", "10–15g"), makeHerb("白芍", "15g"));
          }
          if (hasS("xinxiapi") || hasS("oral_ulcer")) {
            herbs.push(makeHerb("黄连", "5g", "合泻心意治心下痞"));
          }
          if (hasS("dry_throat") || hasS("shangkang")) {
            herbs.push(makeHerb("生石膏", "45g", "清上热"));
          }
          reasoning.push("三阳合病无明显单一大局 → 依铁律「治从少阳」，以小柴胡汤为总枢。");
        }
      } else if (hasS("back_cold_palm") && (hasS("cough") || hasS("asthma"))) {
        meridian = "太阳太阴合病（表寒肺饮）";
        bigPicture = "寒咳典型证（后背冷如掌大）";
        formulaName = "小青龙汤";
        formulaDesc = "后背冷如掌大为寒咳/肺淤水饮典型证，细辛+五味子温宣敛降止咳喘。";
        herbs = [
          makeHerb("麻黄", "6g"),
          makeHerb("桂枝", "10g"),
          makeHerb("干姜", "10g"),
          makeHerb("白芍", "15g"),
          makeHerb("炙甘草", "10g"),
          makeHerb("法半夏", "15g"),
          makeHerb("细辛", "3–6g"),
          makeHerb("五味子", "6–10g")
        ];
      } else if (halfScore >= extScore && halfScore >= intScore && (hasShaoyangCore || halfScore >= 2)) {
        if (hasShaoyangCore) {
          meridian = "少阳病（半表半里・居中）";
          bigPicture = hasS("bitter_mouth") ? "口苦直定少阳（内黏膜系统证）" : "全身/内黏膜/情志为主的少阳证";
          formulaName = hasSevereInterior ? "大柴胡汤" : "小柴胡汤";
          formulaDesc = "以胁痛口苦、往来寒热、眼部或情志等全身表里症状为主，首选小柴胡汤（便秘重则大柴胡汤）。";
          herbs = [
            makeHerb("柴胡", "20g"),
            makeHerb("黄芩", "15g"),
            makeHerb("法半夏", "15g"),
            makeHerb("生姜", "10g"),
            makeHerb("党参", "30g", "或西洋参20g"),
            makeHerb("炙甘草", "10g"),
            makeHerb("大枣", "20g")
          ];
          if (hasSevereInterior) {
            herbs.push(makeHerb("白芍", "15g"), makeHerb("枳实", "10g"), makeHerb("酒大黄", "10g"));
          } else if (hasS("xinxiapi")) {
            herbs.push(makeHerb("黄连", "5g", "兼治心下痞"));
          }
          if (hasS("dry_throat") || hasS("oral_ulcer")) {
            herbs.push(makeHerb("生石膏", "45g", "清上热正法"));
          }
        } else {
          meridian = "中轴寒热夹杂（上热下寒）";
          bigPicture = "上亢/口腔溃疡/肠胃弱（无典型柴胡证）";
          formulaName = "半夏泻心汤";
          formulaDesc = "以肠胃症状、心下痞、口腔溃疡或上盛下虚寒热夹杂为主，黄连主降、干姜升发、参草枣建中（胃弱甚可转甘草泻心汤）。";
          herbs = [
            makeHerb("黄连", "5g", "主降关键药"),
            makeHerb("黄芩", "10g"),
            makeHerb("法半夏", "15g", "辅降，介意可去"),
            makeHerb("干姜", "10g"),
            makeHerb("西洋参", "20–30g", "虚痞用30g"),
            makeHerb("炙甘草", "10g"),
            makeHerb("大枣", "20g")
          ];
        }
      } else if (extScore > 0 && (extScore >= intScore || (isExtIntCombined && !hasSevereInterior))) {
        if (isExtIntCombined) {
          reasoning.push("表里同病且权重不清晰 → 依原则「先表后里」，先解表证。");
        }
        meridian = "太阳病（表・居中）";
        if (hasS("stiff_neck") && hasS("no_sweat")) {
          bigPicture = "太阳表郁缺津液（项背强几几、无汗）";
          formulaName = "葛根汤";
          formulaDesc = "在阳证范畴先补项背津液（粉葛根），再行发汗解表。";
          herbs = [
            makeHerb("粉葛根", "30–60g"),
            makeHerb("麻黄", "6–10g"),
            makeHerb("桂枝", "10–15g"),
            makeHerb("白芍", "15g"),
            makeHerb("生姜", "10g"),
            makeHerb("炙甘草", "10g"),
            makeHerb("大枣", "20g")
          ];
        } else if (hasS("no_sweat") && !jinyeDeficient && !hasS("sweating") && !hasS("aversion_wind")) {
          if (hasS("shangkang") || hasS("dry_throat") || hasS("irritable")) {
            bigPicture = "表郁无汗兼上热烦躁（非温病）";
            formulaName = "大青龙汤";
            formulaDesc = "麻黄汤+桂枝汤+麻杏石甘合方，解表同时以生石膏清上热（温病阳热脉不可用）。";
            herbs = [
              makeHerb("麻黄", "6–10g"),
              makeHerb("桂枝", "10g"),
              makeHerb("杏仁", "15g"),
              makeHerb("生石膏", "45g"),
              makeHerb("生姜", "10g"),
              makeHerb("炙甘草", "10g"),
              makeHerb("大枣", "20g")
            ];
          } else {
            bigPicture = "太阳伤寒（能量无损耗且无汗）";
            formulaName = "麻黄汤";
            formulaDesc = "能量充足且无汗，以麻黄开毛孔、桂枝调能量赴表、杏仁宣肺、甘草护津。若见脉缓或汗出须改桂枝汤。";
            herbs = [makeHerb("麻黄", "6–10g"), makeHerb("桂枝", "10–15g"), makeHerb("杏仁", "15g"), makeHerb("炙甘草", "10g")];
          }
        } else if (hasS("skin_rash") && !jinyeDeficient && !hasS("sweating") && !hasS("aversion_wind")) {
          bigPicture = "太阳表郁轻证（起疹子/小水泡，津液不虚）";
          formulaName = "麻黄桂枝各半汤";
          formulaDesc = "小发汗透疹，兼顾津液。";
          herbs = [
            makeHerb("麻黄", "6g"),
            makeHerb("桂枝", "10g"),
            makeHerb("白芍", "10g"),
            makeHerb("生姜", "10g"),
            makeHerb("杏仁", "10g"),
            makeHerb("炙甘草", "10g"),
            makeHerb("大枣", "20g")
          ];
        } else {
          bigPicture = "太阳中风 / 津液偏虚表证（不可强发汗）";
          formulaName = "桂枝汤";
          formulaDesc = "往表排病且能量/津液有损耗（怕风/汗出/脉缓/脉细），以桂枝开渠道、白芍敛降、姜枣草补中。";
          herbs = [
            makeHerb("桂枝", "10–15g"),
            makeHerb("白芍", "15g"),
            makeHerb("生姜", "10g"),
            makeHerb("炙甘草", "10g"),
            makeHerb("大枣", "20g")
          ];
          if (hasS("constipation_mild") || hasS("constipation_severe")) {
            herbs.push(makeHerb("酒大黄", "6–10g", "细脉津虚兼便秘：桂枝加大黄"));
          }
          if (hasS("dry_throat") || hasS("irritable") || hasS("oral_ulcer")) {
            herbs.push(makeHerb("生石膏", "45g", "兼上热烦躁"));
          }
        }
      } else if (hasSevereInterior && !jinyeDeficient) {
        meridian = "阳明病（居中脉可用承气）";
        bigPicture = "大局在里热便秘";
        formulaName = hasS("nausea_vomit") || hasS("xinxiapi") ? "调胃承气汤" : "小承气汤";
        formulaDesc = "居中脉见阳明实热便秘可用承气汤通下（若伴胃痛优先调胃承气汤）。";
        herbs =
          formulaName === "调胃承气汤"
            ? [makeHerb("酒大黄", "10g"), makeHerb("芒硝", "6g"), makeHerb("炙甘草", "10g")]
            : [makeHerb("酒大黄", "10g"), makeHerb("厚朴", "15–20g"), makeHerb("枳实", "10g")];
      } else if (hasXiexinCore || isUpperExcessLowerDeficient) {
        meridian = "中焦脾胃弱（寒热夹杂）";
        bigPicture = "脾胃中轴弱・上下不交通（呕/利/痞）";
        formulaName = "半夏泻心汤";
        formulaDesc = "居中脉见心下痞、呕吐、腹泻、口腔溃疡或上亢下虚，以半夏泻心汤调中轴、通上下。";
        herbs = [
          makeHerb("黄连", "5g", "主降关键药"),
          makeHerb("黄芩", "10g"),
          makeHerb("法半夏", "15g"),
          makeHerb("干姜", "10g"),
          makeHerb("西洋参", "20–30g", "虚痞用30g"),
          makeHerb("炙甘草", "10g"),
          makeHerb("大枣", "20g")
        ];
      } else {
        meridian = "中焦调和（居中平脉）";
        bigPicture = "无明显偏颇大局，先调中轴兼顾主症";
        formulaName = "半夏泻心汤 / 桂枝汤方向";
        formulaDesc = "当前症状较分散或属模糊证，建议结合舌象与主诉进一步聚焦第一大局。";
        herbs = [
          makeHerb("黄芩", "10g"),
          makeHerb("黄连", "3–5g"),
          makeHerb("干姜", "6–10g"),
          makeHerb("西洋参", "20g"),
          makeHerb("炙甘草", "10g"),
          makeHerb("大枣", "20g")
        ];
      }
    }

    // 4. 五大淤堵与咳嗽随证加味（严守阴阳大局不掣肘）
    const adjunctNotes = [];
    const addHerbIfMissing = (name, dose, prep) => {
      if (!herbs.some((h) => h.name === name)) {
        herbs.push(makeHerb(name, dose, prep));
      }
    };

    if (hasS("cough") || hasS("asthma")) {
      if (zone === "yang") {
        addHerbIfMissing("桔梗", "15g", "阳热咳嗽宣肺");
        addHerbIfMissing("杏仁", "15g", "后下/宣肺");
        adjunctNotes.push("阳热脉咳嗽：配桔梗、杏仁合清火药宣肺止咳。");
      } else if (zone === "yin") {
        addHerbIfMissing("细辛", "3–6g", "阴寒咳喘温宣");
        addHerbIfMissing("五味子", "6g", "下敛降气");
        addHerbIfMissing("桔梗", "15g");
        adjunctNotes.push("阴寒脉咳嗽：用姜、细辛、五味子温散敛降。");
      } else if (formulaName !== "小青龙汤") {
        addHerbIfMissing("桔梗", "15g", "平性宣肺止咳");
        addHerbIfMissing("杏仁", "15g", "后下/平性止咳");
        adjunctNotes.push("居中脉咳嗽：加杏仁+桔梗（平性宣肺止咳经典药对）。");
      }
    }

    if (hasS("qizhi")) {
      if (zone === "yin" || jinyeDeficient) {
        addHerbIfMissing("陈皮", "10–15g", "较枳朴温和");
        adjunctNotes.push("气滞加味：津虚/阴脉优先用陈皮（较枳实、厚朴温和，平性寒热皆宜）。");
      } else {
        addHerbIfMissing("陈皮", "10g");
        addHerbIfMissing("厚朴", "15g", "下焦肠道气滞");
        adjunctNotes.push("气滞加味：加陈皮、厚朴（平性，寒热均可用；深层气滞可考虑香附/木香）。");
      }
    }

    if (hasS("shi_cold")) {
      if (zone === "yang") {
        alerts.push({
          level: "warn",
          title: "大局冲突拦截：阳热脉不加温燥寒湿药",
          text: "虽勾选寒湿表现，但脉属阳热大局，已拦截藿香、白豆蔻等温热药，防助热掣肘。"
        });
      } else {
        addHerbIfMissing("藿香", "6–10g");
        addHerbIfMissing("白豆蔻", "6–10g");
        adjunctNotes.push("寒湿加味：加藿香、白豆蔻芳化寒湿。");
      }
    }

    if (hasS("shi_hot")) {
      if (zone === "yin") {
        alerts.push({
          level: "warn",
          title: "阴寒脉慎用苦寒祛湿热药",
          text: "脉属阴寒，祛湿热仅可极轻佐黄芩/滑石，避免苦寒伤阳。"
        });
      } else {
        addHerbIfMissing("滑石", "15–20g", "利尿清湿热");
        if (!herbs.some((h) => h.name === "黄芩")) addHerbIfMissing("黄芩", "10g");
        adjunctNotes.push("湿热加味：加滑石、黄芩（小剂量酒大黄亦可利尿，黄连慎勿重用）。");
      }
    }

    if (hasS("shuiyin")) {
      addHerbIfMissing("茯苓", "30g", "下行利水");
      addHerbIfMissing("白术", "15–30g", "运化中焦里水");
      if (zone !== "yang") {
        addHerbIfMissing("苍术", "15g", "与白术合用增量");
      }
      adjunctNotes.push("中焦水饮加味：加茯苓、白术（平性健胃不上火，可与苍术合用增量；肿在腰下从小便解）。");
    }

    if (hasS("yongnong_lung")) {
      addHerbIfMissing("薏苡仁", "30g", "排脓");
      addHerbIfMissing("冬瓜子", "20g", "排脓");
      addHerbIfMissing("干鱼腥草", "20g");
      addHerbIfMissing("芦根", "15g");
      adjunctNotes.push("肺痈加味：融入千金苇茎汤排脓组（薏苡仁、冬瓜子、鱼腥草、芦根，皆平/微寒）。");
    }

    if (hasS("yongnong_gut")) {
      addHerbIfMissing("薏苡仁", "30g", "排脓");
      addHerbIfMissing("冬瓜子", "20g");
      addHerbIfMissing("败酱草", "15–20g", "平性治肠痈");
      addHerbIfMissing("桃仁", "15g");
      adjunctNotes.push("肠痈加味：加薏苡仁、冬瓜子、败酱草、桃仁（平性为主，不掣肘阴阳）。");
    }

    if (hasS("yuxue")) {
      addHerbIfMissing("桃仁", "15g", "平性祛瘀");
      addHerbIfMissing("丹皮", "15g", "热性血瘀可用");
      if (zone === "yang") {
        addHerbIfMissing("三七", "3g", "热性血瘀三味之一");
        adjunctNotes.push("热性瘀血加味：仅用平性「桃仁、丹皮、三七」，严禁使用温热的当归、川芎。");
      } else {
        adjunctNotes.push("瘀血加味：在主方中加平性桃仁、丹皮（偏寒血虚时方可酌配阿胶、当归、川芎）。");
      }
    }

    // 5. 自动安全红线硬校验（绝不容错）
    // 5.1 十八反：炮附子 × 法半夏
    const hasFuzi = herbs.some((h) => h.name === "炮附子");
    const hasBanxia = herbs.some((h) => h.name === "法半夏");
    if (hasFuzi && hasBanxia) {
      herbs = herbs.filter((h) => h.name !== "法半夏");
      alerts.push({
        level: "warn",
        title: "已自动触发「十八反」安全拦截",
        text: "附子与半夏绝对不可同用！系统已自动从推荐药味中剔除「法半夏」。"
      });
    }

    // 5.2 阳热证禁热药兜底校验
    if (zone === "yang") {
      const removedHot = herbs.filter((h) => HOT_HERBS.has(h.name)).map((h) => h.name);
      if (removedHot.length > 0) {
        herbs = herbs.filter((h) => !HOT_HERBS.has(h.name));
        alerts.push({
          level: "warn",
          title: "已自动触发「阳热脉禁热药」拦截",
          text: `当前为阳热脉，已自动剔除与大局相左的温热药：${removedHot.join("、")}。`
        });
      }
    }

    // 5.3 阴寒证禁汗下兜底校验
    if (zone === "yin") {
      const hasMahuang = herbs.some((h) => h.name === "麻黄");
      const hasGuizhi = herbs.some((h) => h.name === "桂枝");
      if (hasMahuang && hasGuizhi) {
        herbs = herbs.filter((h) => h.name !== "麻黄");
        alerts.push({
          level: "warn",
          title: "已自动触发「阴证不可汗」拦截",
          text: "阴寒脉不可发汗（麻黄、桂枝不可同用），已自动剔除麻黄。"
        });
      }
      const removedPurge = herbs.filter((h) => h.name === "芒硝" || h.name === "酒大黄").map((h) => h.name);
      if (removedPurge.length > 0) {
        herbs = herbs.filter((h) => h.name !== "芒硝" && h.name !== "酒大黄");
        alerts.push({
          level: "warn",
          title: "已自动触发「阴证不可下」拦截",
          text: `阴寒脉严禁攻下，已自动剔除：${removedPurge.join("、")}。`
        });
      }
    }

    // 5.4 心悸/失眠慎用麻黄红线
    if (hasS("palpitation") && herbs.some((h) => h.name === "麻黄")) {
      alerts.push({
        level: "danger",
        title: "心悸 / 失眠红线：慎用麻黄",
        text: "您勾选了心悸/早搏/严重失眠，按刘希彦临床规范「有心悸和失眠的证，一般不用麻黄」，且麻黄晚上睡前绝对不可服用；建议去麻黄或改用桂枝/石膏方向。"
      });
    } else if (herbs.some((h) => h.name === "麻黄")) {
      adjunctNotes.push("服法提醒：方含麻黄，晚上睡前不可服用，以免影响睡眠。");
    }

    // 5.5 炮附子先煎提醒
    if (herbs.some((h) => h.name === "炮附子")) {
      adjunctNotes.push("煎法必读：炮附子必须水开后先煎 1 小时，再入其余诸药同煎 20–30 分钟。");
    }

    // 5.6 津液虚不可汗提示
    if (jinyeDeficient && (hasS("no_sweat") || hasS("fever")) && zone !== "yin") {
      reasoning.push("津液虚不可直接发汗：须先顾护津液（桂枝汤/葛根汤/白虎汤方向），在能量之间做进退。");
    }

    return {
      empty: false,
      zone,
      zoneLabel,
      zonePillClass,
      adjustedScore: Number(adjustedScore.toFixed(1)),
      imbalances,
      channelPct,
      meridian,
      bigPicture,
      formulaName,
      formulaDesc,
      herbs,
      adjunctNotes,
      alerts,
      reasoning
    };
  }

  global.JingfangEngine = {
    PULSE_OPTIONS,
    SYMPTOM_GROUPS,
    PRESETS,
    HERB_META,
    infer
  };
})(window);

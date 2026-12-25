/* =========================================================================
   HALCYON · 인물 관계도 데이터
   이 파일은 tools/relations-maker.html 에서 편집 후 내보내기로 만드는 것을 권장합니다.
   (직접 고쳐도 됩니다. 인물 id 는 data/characters.js 의 id 와 같아야 합니다.)

   types    관계 유형 (선 색 · 선 모양)
   groups   관계도에 표시할 그룹과 소속 인물
   links    관계선  dir: "both"(양방향) · "forward"(from → to) · "none"(화살표 없음)
            인물 대신 그룹(유닛)을 잇고 싶으면 "@그룹id" 로 적습니다.  예) "to": "@rearguard"
   extras   OC 가 아닌 인물(ARCH 원작 캐릭터 등). 로스터에는 나오지 않고 관계도에만 표시됩니다.
   thoughts 인물을 눌렀을 때 보이는 "그 인물이 상대를 어떻게 생각하는지"
   bundles  여러 명을 묶어서 소개하는 칸
   ========================================================================= */

window.HALCYON_RELATIONS = {
  "types": [
    { "id": "family", "label": "가족", "color": "#f2b48c", "line": "solid" },
    { "id": "bond",   "label": "친분", "color": "#8fb3ff", "line": "solid" },
    { "id": "trust",  "label": "신뢰", "color": "#7fd6c2", "line": "solid" },
    { "id": "coop",   "label": "협력", "color": "#c3a6ff", "line": "solid" },
    { "id": "rival",  "label": "대립", "color": "#ff7a7a", "line": "dashed" }
  ],

  "groups": [
    { "id": "vanguard",  "name": "VANGUARD ∅",   "note": "", "color": "#a0bbf7", "members": ["firn", "liberty", "rem"] },
    { "id": "rearguard", "name": "REARGUARD",    "note": "", "color": "#5b7ff2", "members": ["kain", "lily", "short", "nocturne", "avici"] },
    { "id": "agent",     "name": "AGENT",        "note": "", "color": "#e58a1f", "members": ["marigold"] },
    { "id": "acolyte",   "name": "ACOLYTE",      "note": "", "color": "#8a96ab", "members": ["sora"] },
    { "id": "support",   "name": "HARMONY · SUPPORT", "note": "", "color": "#9ca3af", "members": ["dawn", "muse"] },
    { "id": "sfs",       "name": "HARMONY · S.F.S.",  "note": "", "color": "#d65454", "members": ["tenuun", "cairn", "echo"] },
    { "id": "rst",       "name": "HARMONY · R.S.T.",  "note": "", "color": "#2f9e5b", "members": ["dove"] },
    { "id": "core",      "name": "HARMONY · CORE",    "note": "", "color": "#b794f4", "members": ["lexi", "polaris"] }
  ],

  "links": [
    { "from": "kain",  "to": "sora",  "type": "family", "label": "남매", "dir": "both" },
    { "from": "firn",  "to": "lily",  "type": "family", "label": "자매", "dir": "both" },
    { "from": "cairn", "to": "@rearguard", "type": "bond", "label": "주둔 임무 당시 파견 가이드 · 부대 전체와 친분", "dir": "both" },
    { "from": "polaris", "to": "@rst", "type": "coop", "label": "작전분석팀 · R.S.T.와 협력하는 경우가 많음", "dir": "both" },
    { "from": "kain",  "to": "short", "type": "bond",   "label": "동생 같은 존재", "dir": "forward" }
  ],

  "thoughts": {
    "kain": [
      { "to": "sora",  "text": "소중한 여동생. 목숨을 바칠 수 있다." },
      { "to": "cairn", "text": "상호신뢰 관계." },
      { "to": "short", "text": "동생 같음." }
    ]
  },

  "extras": [],

  "bundles": [
    { "members": ["kain", "short", "cairn"], "title": "주식 공유하는 사이", "text": "" },
    { "members": ["kain", "short", "nocturne", "avici"], "title": "마작하는 사이", "text": "" }
  ]
};

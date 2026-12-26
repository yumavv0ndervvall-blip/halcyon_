/* =========================================================================
   HALCYON · 캐릭터 명부 (사이트 전체가 이 파일 하나를 참조합니다)

   ▸ 로스터, 인물 관계도, 메인 화면, 프로필/관계도 메이커가 모두 여기서 읽습니다.
   ▸ 새 캐릭터 추가:  list 에 한 줄 추가 + images/profile/{id}_pf.png 업로드
   ▸ 프로필 페이지를 올렸다면:  page 에 파일 이름(확장자 제외)을 적으면 열람 가능 상태가 됩니다.
       예) page: "roster/kain"  →  roster/kain.html 로 연결 (프로필 페이지는 roster 폴더에 둡니다)
   ▸ attr:  fire · water · wind · lightning · ice · plant · none
   ========================================================================= */

window.HALCYON_CHARACTERS = {
  groups: [
    { id: "vanguard",        name: "VANGUARD ∅",   sub: "",                    cls: "S-CLASS",   color: "#a0bbf7", page: "alpha" },
    { id: "rearguard",       name: "REARGUARD",    sub: "",                    cls: "S-CLASS",   color: "#5b7ff2", page: "rearguard" },
    { id: "agent",           name: "AGENT",        sub: "",                    cls: "A-B CLASS", color: "#e58a1f" },
    { id: "acolyte",         name: "ACOLYTE",      sub: "",                    cls: "C-CLASS",   color: "#8a96ab" },
    { id: "harmony-support", name: "HARMONY DIV.", sub: "SUPPORT",             cls: "",          color: "#9ca3af" },
    { id: "harmony-sfs",     name: "HARMONY DIV.", sub: "S.F.S. (특수현장지원팀)", cls: "",        color: "#d65454", page: "sfs" },
    { id: "harmony-rst",     name: "HARMONY DIV.", sub: "R.S.T. (긴급제압팀)",    cls: "",        color: "#2f9e5b" },
    { id: "harmony-core",    name: "HARMONY DIV.", sub: "CORE",                cls: "",          color: "#b794f4" }
  ],

  list: [
    { id: "firn",     name: "피른",     code: "FIRN",     group: "vanguard",        attr: "ice",       grade: "S급 얼음",   page: "" },
    { id: "liberty",  name: "리버티",   code: "LIBERTY",  group: "vanguard",        attr: "wind",      grade: "S급 바람",   page: "" },
    { id: "rem",      name: "렘",       code: "REM",      group: "vanguard",        attr: "lightning", grade: "S급 번개",   page: "" },

    { id: "kain",     name: "카인",     code: "KAIN",     group: "rearguard",       attr: "fire",      grade: "S급 불",     page: "roster/kain" },
    { id: "lily",     name: "릴리",     code: "LILY",     group: "rearguard",       attr: "plant",     grade: "S급 풀",     page: "" },
    { id: "short",    name: "쇼트",     code: "SHORT",    group: "rearguard",       attr: "lightning", grade: "S급 번개",   page: "" },
    { id: "nocturne", name: "녹턴",     code: "NOCTURNE", group: "rearguard",       attr: "wind",      grade: "S급 바람",   page: "" },
    { id: "avici",    name: "아비치",   code: "AVICI",    group: "rearguard",       attr: "water",     grade: "S급 물",     page: "" },

    { id: "marigold", name: "메리골드", code: "MARIGOLD", group: "agent",           attr: "plant",     grade: "B급 풀",     page: "" },

    { id: "sora",     name: "소라",     code: "SORA",     group: "acolyte",         attr: "water",     grade: "C급 물",     page: "" },

    { id: "dawn",     name: "다운",     code: "DAWN",     group: "harmony-support", attr: "fire",      grade: "S급 불",     page: "" },
    { id: "muse",     name: "뮤즈",     code: "MUSE",     group: "harmony-support", attr: "lightning", grade: "S급 번개",   page: "" },

    { id: "tenuun",   name: "테눈",     code: "TENUUN",   group: "harmony-sfs",     attr: "wind",      grade: "S급 바람",   page: "" },
    { id: "cairn",    name: "케언",     code: "CAIRN",    group: "harmony-sfs",     attr: "ice",       grade: "S급 얼음",   page: "" },
    { id: "echo",     name: "에코",     code: "ECHO",     group: "harmony-sfs",     attr: "none",      grade: "B급 무속성", page: "" },

    { id: "dove",     name: "도브",     code: "DOVE",     group: "harmony-rst",     attr: "water",     grade: "S급 물",     page: "" },

    { id: "lexi",     name: "Dr. 렉시", code: "DR. LEXI", group: "harmony-core",    attr: "none",      grade: "S급 무속성", page: "roster/lexi" },
    { id: "polaris",  name: "폴라리스", code: "POLARIS",  group: "harmony-core",    attr: "none",      grade: "A급 무속성", page: "" }
  ]
};

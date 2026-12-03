MUMU V67 — 테스트 상단 내비게이션 및 진행률 위치 조정. V66 결과 화면 유지.

MUMU V44 — 배포 안내

기본 배포: 기존과 동일하게 index.html, sw.js를 GitHub 저장소 루트에 덮어쓰면 됩니다. API 없이도 12개 선택지 기반 상세 결과가 정상 표시됩니다.

실제 AI 분석 (선택 기능): api/love-analysis.mjs를 같은 저장소의 api 폴더에 업로드합니다. Vercel에서 Functions 경로가 인식되는지 확인하고, 환경변수 OPENAI_API_KEY 및 MUMU_AI_ENABLED=true를 설정한 뒤 재배포하세요. MUMU_AI_MODEL은 선택이며 기본 gpt-4.1-mini입니다. 기본값으로 AI는 비활성화됩니다.
공개 활성화 전에 Vercel Firewall에서 /api/love-analysis POST에 대한 요청 제한 및 필요 시 접근 제어를 설정하고 API 사용량/비용 알림을 구성하세요. 현재 앱에 계정 인증이 없어 이 엔드포인트 자체는 공개 호출될 수 있습니다. API 키를 HTML이나 GitHub에 넣지 마세요.
AI가 활성화되면 결과 페이지에 선택 버튼과 전송 안내가 나타납니다. 버튼을 누를 때만 12개 선택지 번호를 서버로 전송합니다. 서버는 해당 선택지 텍스트와 로컬 유형을 OpenAI에 전달하며 store:false를 설정합니다. 닉네임·커플 코드·날짜는 전송하지 않습니다. API 오류 시 기존 상세 결과를 유지합니다.
실제 API 호출 및 Vercel 배포 검증은 아직 수행하지 않았습니다.

V41: 4개 독립 결과 카드 및 스크롤 등장 효과.

V42: 분석 본문 강조 제거, 일반 글자 굵기로 통일.

V43: Figma Frame 1에서 렌더링한 16종 캐릭터 이미지 내장. 원본 다운로드 제한으로 축소된 렌더 이미지 사용. 별도 등록 및 외부 이미지 URL 불필요.

V44: 이전 제작 원본 캐릭터 시트와 13번 고해상도 원본으로 교체. 원래 해상도 및 투명 배경 유지, 무손실 WebP 내장.

V45: shop with local coin balance and inventory; 5 coins per new completed mission. No character dressing or server sync yet.

V48: Move test count above start button; unify test flow safe-area background.

V66 FINAL: V56 개인 결과 및 V65 커플 결과 통합. 고해상도 배포 이미지 복원. 상대방은 같은 기기에서 12문항을 직접 입력하며, 서버 동기화 및 커플 AI 분석은 미구현. 기존 manifest 및 icons 폴더는 삭제하지 마세요 (V49 ZIP에 포함되지 않았던 기존 리소스). 기존 저장소에 덮어쓰기 방식으로 배포.

V68: 하단 메뉴 홈 / 테스트 / 발자국 / 보관함. 테스트 허브 추가.

V69: Figma 253:77 original test icon; mobile zoom restrictions; cache v69.

V70: dress room, six costume assets, couple preview, effects, local closet.

V71: 단색 페이지 배경 #FFF0F5 통일. 일러스트 및 카드 유지.

V78: footprints header, quiz navigation, loading animation, result title and footer note updates.

V79: loading screen uses waiting MUMU illustration and animated icon glows.

V80: Love type intro headline, subtitle, and CTA revised.

V81: stable randomly generated demo partner answers, no manual re-entry, distinct chemistry entry modes.

V82: waiting demo button removed, animated decorative icons, automatic demo progression, quick 3-question mini test on test hub.

V83: removed invented 3-question mini quiz; test tab immediately displays saved personal and couple results.

V84: random saved partner choice; automatic result scroll; contextual missions and detailed analysis; /api/match-insight AI when OPENAI_API_KEY is configured (otherwise built-in suggestions).

V85: original art icon layers animated, intro skip home, 5-category mission rotation, footprint illustrative demos, coin past-life mini-game, scrolling/typography, analysis card.

V89 QA: continuous 5-day footprints scroll, top/bottom jump buttons; compact past-life 2-coin mini-game after retake; original waiting bubble/alert sprites animated; skip goes home; staged result scroll.
\nV90: isolated localStorage for fresh testing; completed love test returns home after splash; use ?reset=1 for full QA reset.\n
V91: past-life occupations, 3 chapters, fun scores, copy story, 2 coins per new draw. Optional /api/past-life-story via OPENAI_API_KEY.

V92: connect without linking, simplified home, type card artwork/spacing, mini test card polish. Pair code remains demo-only.\n\nV93: hide unlinked OUR TYPE; restore compact mini-test; make 100-day footprint map touch-scrollable; ribbon only in accessory shop.\n
V94: auto-migrate old paid past-life results to full story without coin charge; fix role randomization; PNG card save.

V95: Past-life auto-scroll story sequence, manual touch/wheel interruption, pause/resume, reduced-motion support, fonts and card animations.

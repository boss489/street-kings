# 에셋 출처

2026-12-18에 이 프로젝트를 위해 제작했습니다. 기존 스포츠 게임의 캐릭터·로고·유니폼·UI·경기장을 가져오지 않았습니다.

| 파일 | 제작 방법 |
|---|---|
| `public/assets/sunset-park.png` | 내장 image_gen 도구로 생성한 석양 공원 코트 |
| `public/assets/jay-keyart.png` | 내장 image_gen 도구로 생성한 독창적 JAY 캐릭터 키 아트, 투명 배경 |
| `school-yard`, `coastline`, `underpass`, `high-rise`, `neon-block`, `iron-works`, `varsity`, `pro-arena`, `world-finals` PNG | 내장 image_gen 도구로 생성한 지역별 코트 원화 |
| `public/assets/players/*.svg` | 직접 작성한 SVG 곡선·그라데이션·의상·얼굴·신발. `npm run assets`로 재생성 |
| `public/assets/ball.svg`, `icon.svg` | 직접 작성한 SVG |
| HUD 아이콘 | `src/ui/icons.ts`의 직접 작성한 SVG 경로 |
| 효과음·음악 | `src/audio/sound.ts`의 Web Audio 오실레이터·필터·노이즈 버퍼, 외부 샘플 없음 |

이미지 생성은 내장 도구로 실행했습니다. 생성 결과를 프로젝트 `public/assets/`로 복사했으며 개발자의 홈 디렉터리를 참조하지 않습니다. 게임 실행 시 이미지 생성 API나 네트워크 AI 서비스가 필요하지 않습니다.

## 코트 프롬프트

공통 프롬프트:

> Production game environment background for original illustrated basketball game STREET KINGS. 16:9 landscape. Premium detailed hand-painted semi-realistic cartoon sports game art. [LOCATION]. Exact consistent camera: high oblique frontal symmetrical view over a half court; the entire bottom 65 percent is flat uninterrupted playing surface with subtle material texture and no markings at all; rear boundary at y=31%, architecture and scenery only in upper 31%. Side props only in leftmost/rightmost 10%. DO NOT draw basketball hoops, backboards, nets, people, players, court lines, lettering, text or interface. These will be separate animated layers. Clear readable gameplay space, beautiful cinematic light, high quality environment painting. No brands.

장소별 명세:

- SUNSET PARK: golden sunset, peach light, indigo shadows, teal and terracotta worn pavement, apartments, leafy trees, fence, benches, bags, streetlights, graffiti, water tanks.
- SCHOOL YARD: school outdoor court, brick school building, tall windows, worn blue surface, benches, late afternoon warm light.
- COASTLINE: beach boardwalk, teal waves, sailboats, palms, sand, turquoise court, peach sunset.
- UNDERPASS: concrete overpass, columns at outer edges, shafts of sunset, street art, grey green court.
- HIGH RISE: rooftop court, glass towers, orange clouds, safety fence, rose and navy court.
- NEON BLOCK: urban night, violet storefront lights, cyan fence, deep blue asphalt, purple sky and graffiti.
- IRON WORKS: abandoned factory, weathered brick, arched windows, pipes, amber beams, charcoal surface.
- VARSITY: university gym, polished wood, navy/gold decor, bleachers, afternoon windows.
- PRO ARENA: professional indoor arena, empty spectator seating, spotlights, red/blue panels, wooden floor.
- WORLD FINALS: futuristic championship stadium, gold/violet lights, dark teal floor, ceremonial illumination.

## JAY 키 아트 프롬프트

> Original premium 2D illustrated sports game character key art, full-body athletic male street basketball point guard JAY, age 24, warm brown skin, dark short textured curls with shaved sides, expressive face, athletic believable 6.5 heads tall anatomy. Wearing highly detailed burnt orange sleeveless jersey with small off-white number 03 and text KINGS, dark charcoal loose basketball shorts with lime trim, white orange modern high top basketball shoes without any brand logos, white wrist tape and thin lime headband. Dynamic low wide crossover dribble pose, knees bent, one sneaker forward strongly foreshortened, left hand extended for balance, right hand pushing an orange basketball beside his right thigh, confident intense friendly expression. 3/4 frontal camera, full figure including both shoes and ball entirely within frame. Beautiful stylized semi realistic hand painted comic sports illustration, rich cel shading, warm sunset rim light, fine fabric folds, muscular arms, natural hands, strong silhouette, subtle dark ink edges, AAA mobile sports game promotional character. Truly transparent background, isolated cutout, no ground, no text outside jersey, no shadow background, no frame. Original fictional character.

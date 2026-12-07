import type { DecorCategory, DecorItem } from '../types/game';

/** 카테고리 한글 라벨 및 정렬 순서 */
export const DECOR_CATEGORY_META: {
  id: DecorCategory;
  label: string;
  group: 'room' | 'pet';
}[] = [
  { id: 'theme', label: '방 테마', group: 'room' },
  { id: 'bed', label: '침대', group: 'room' },
  { id: 'window', label: '창문', group: 'room' },
  { id: 'rug', label: '러그', group: 'room' },
  { id: 'toy', label: '장난감', group: 'room' },
  { id: 'wall', label: '벽장식', group: 'room' },
];

/** 최초 시작 시 기본 보유하는 4종 아이템 ID */
export const DEFAULT_OWNED_DECOR_IDS: string[] = [
  'theme-sunny-room',
  'bed-cloud-sofa',
  'window-sunny-wood',
  'rug-star-yellow',
];

/**
 * V5 Phase 2 총 61종 꾸미기 아이템 마스터 데이터
 * - 기존 19종 실제 PNG 에셋 100% 유지 + 신규 42종 (추후 PNG 교체용 imageUrl 완비)
 * - 모든 좌표(x, y)는 4:3 방 기준 중심 퍼센트(%) 좌표이며, 가구 크기를 70~75% 컴팩트하게 최적화
 */
export const DECOR_ITEMS: DecorItem[] = [
  // ===================== 1. 방 테마 (8종: 기존 5 PNG + 신규 3종) =====================
  { id: 'theme-sunny-room', name: '햇살 파스텔 방', category: 'theme', price: 0, x: 50, y: 50, width: 100, height: 100, giftBoxExclusive: false, imageUrl: '/assets/rooms/bg_pastel.png', primaryColor: '#FFF3C4', secondaryColor: '#F3C677', description: '따뜻한 햇살이 들어오는 기본 파스텔 방이에요.' },
  { id: 'theme-pastel-sky', name: '반짝 바다 하늘 방', category: 'theme', price: 300, x: 50, y: 50, width: 100, height: 100, giftBoxExclusive: false, imageUrl: '/assets/rooms/bg_ocean.png', primaryColor: '#D6F0FF', secondaryColor: '#B8E0F6', description: '시원한 바다와 푸른 하늘이 펼쳐진 파스텔 방이에요.' },
  { id: 'theme-candy-pink', name: '딸기 크림 캔디 방', category: 'theme', price: 320, x: 50, y: 50, width: 100, height: 100, giftBoxExclusive: false, imageUrl: '/assets/rooms/bg_candy.png', primaryColor: '#FFE0EC', secondaryColor: '#F9B8D0', description: '달콤한 딸기 크림과 사탕이 가득한 핑크 방이에요.' },
  { id: 'theme-forest-camp', name: '초록 숲속 오두막', category: 'theme', price: 350, x: 50, y: 50, width: 100, height: 100, giftBoxExclusive: false, imageUrl: '/assets/rooms/bg_forest.png', primaryColor: '#DCFCE7', secondaryColor: '#C8A27A', description: '싱그러운 나뭇잎과 원목 마루가 어우러진 숲속 방이에요.' },
  { id: 'theme-starry-night', name: '반짝 별빛 우주 방', category: 'theme', price: 380, x: 50, y: 50, width: 100, height: 100, giftBoxExclusive: false, imageUrl: '/assets/rooms/bg_space.png', primaryColor: '#2E2A5E', secondaryColor: '#483D8B', description: '밤하늘의 별과 행성이 빛나는 신비한 우주 방이에요.' },
  { id: 'theme-forest-night', name: '숲속 별밤 캠핑 방', category: 'theme', price: 360, x: 50, y: 50, width: 100, height: 100, giftBoxExclusive: false, imageUrl: '/assets/rooms/bg_forest_night.png', primaryColor: '#1E3A5F', secondaryColor: '#6B4E3D', description: '반딧불이와 별빛이 반짝이는 포근한 숲속 밤 방이에요.' },
  { id: 'theme-spring-garden', name: '봄꽃 햇살 정원 방', category: 'theme', price: 340, x: 50, y: 50, width: 100, height: 100, giftBoxExclusive: false, imageUrl: '/assets/rooms/bg_spring_garden.png', primaryColor: '#FEF9C3', secondaryColor: '#A7F3D0', description: '벚꽃과 민들레가 흩날리는 화사한 봄 정원 방이에요.' },
  { id: 'theme-winter-snow', name: '겨울 눈송이 오두막', category: 'theme', price: 400, x: 50, y: 50, width: 100, height: 100, giftBoxExclusive: true, imageUrl: '/assets/rooms/bg_winter_snow.png', primaryColor: '#E0F2FE', secondaryColor: '#CBD5E1', description: '[희귀] 포근한 눈송이가 내리는 겨울 방이에요. (상자 또는 400별 직구)' },

  // ===================== 2. 침대 (7종: 기존 2 PNG + 신규 5종) =====================
  { id: 'bed-cloud-sofa', name: '구름 솜사탕 침대', category: 'bed', price: 0, x: 20, y: 74, width: 22, height: 19, giftBoxExclusive: false, imageUrl: '/assets/furniture/bed_cloud.png', primaryColor: '#FFFFFF', secondaryColor: '#90E0EF', description: '하늘 구름 위에 누운 듯한 폭신한 기본 침대예요.' },
  { id: 'bed-strawberry-house', name: '아늑한 캠핑 텐트 침대', category: 'bed', price: 210, x: 20, y: 72, width: 23, height: 22, giftBoxExclusive: false, imageUrl: '/assets/furniture/bed_tent.png', primaryColor: '#FF6B9D', secondaryColor: '#FFFDF5', description: '아늑하게 쏙 들어갈 수 있는 포근한 텐트 하우스 침대예요.' },
  { id: 'bed-donut-orange', name: '폭신 도넛 방석', category: 'bed', price: 150, x: 20, y: 76, width: 21, height: 17, giftBoxExclusive: false, imageUrl: '/assets/furniture/bed_donut.png', primaryColor: '#FF944D', secondaryColor: '#FFE5B4', description: '동그랗고 폭신한 오렌지 도넛 모양 펫 방석이에요.' },
  { id: 'bed-berry-cake', name: '딸기 생크림 침대', category: 'bed', price: 190, x: 20, y: 74, width: 22, height: 19, giftBoxExclusive: false, imageUrl: '/assets/furniture/bed_cake.png', primaryColor: '#FF6B9D', secondaryColor: '#FFFDF7', description: '달콤한 딸기 케이크 모양의 폭신한 침대예요.' },
  { id: 'bed-dino-nest', name: '공룡 나뭇잎 둥지', category: 'bed', price: 200, x: 20, y: 75, width: 22, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/bed_dino.png', primaryColor: '#52E082', secondaryColor: '#D97706', description: '초록 나뭇잎 쿠션이 깔린 튼튼한 공룡 둥지예요.' },
  { id: 'bed-moon-cradle', name: '초승달 요람 침대', category: 'bed', price: 230, x: 20, y: 73, width: 22, height: 20, giftBoxExclusive: false, imageUrl: '/assets/furniture/bed_moon.png', primaryColor: '#FFCF33', secondaryColor: '#A78BFA', description: '노란 초승달에 기대어 잠드는 포근한 요람이에요.' },
  { id: 'bed-royal-velvet', name: '황금 왕관 벨벳 침대', category: 'bed', price: 400, x: 20, y: 73, width: 23, height: 20, giftBoxExclusive: true, imageUrl: '/assets/furniture/bed_royal.png', primaryColor: '#A78BFA', secondaryColor: '#FFCF33', description: '[희귀] 황금 왕관 장식이 빛나는 최고급 침대예요. (상자 또는 400별 직구)' },

  // ===================== 3. 창문 (6종: 기존 2 PNG + 신규 4종) =====================
  { id: 'window-sunny-wood', name: '햇살 원목 창문', category: 'window', price: 0, x: 22, y: 26, width: 19, height: 22, giftBoxExclusive: false, imageUrl: '/assets/furniture/window_sunny.png', primaryColor: '#7DD3FC', secondaryColor: '#D97706', description: '파란 하늘과 하얀 구름이 보이는 따뜻한 기본 창문이에요.' },
  { id: 'window-starry-round', name: '별빛 밤하늘 창문', category: 'window', price: 220, x: 22, y: 26, width: 19, height: 22, giftBoxExclusive: false, imageUrl: '/assets/furniture/window_night.png', primaryColor: '#312E81', secondaryColor: '#FFCE31', description: '초승달과 반짝이는 별이 보이는 밤하늘 창문이에요.' },
  { id: 'window-rainbow-arch', name: '무지개 아치 창문', category: 'window', price: 180, x: 22, y: 26, width: 19, height: 22, giftBoxExclusive: false, imageUrl: '/assets/furniture/window_rainbow.png', primaryColor: '#FF6B9D', secondaryColor: '#FFCF33', description: '창밖으로 선명한 무지개가 떠 있는 아치 창문이에요.' },
  { id: 'window-flower-box', name: '꽃 화분 테라스 창', category: 'window', price: 200, x: 22, y: 27, width: 20, height: 23, giftBoxExclusive: false, imageUrl: '/assets/furniture/window_flower.png', primaryColor: '#52E082', secondaryColor: '#FF6B9D', description: '창틀에 알록달록 꽃이 활짝 핀 테라스 창문이에요.' },
  { id: 'window-porthole', name: '우주선 둥근 창문', category: 'window', price: 210, x: 22, y: 26, width: 18, height: 21, giftBoxExclusive: false, imageUrl: '/assets/furniture/window_porthole.png', primaryColor: '#1E1B4B', secondaryColor: '#38BDF8', description: '토성과 별들이 반짝이는 둥근 우주선 창문이에요.' },
  { id: 'window-heart-curtain', name: '핑크 커튼 창문', category: 'window', price: 400, x: 22, y: 26, width: 20, height: 22, giftBoxExclusive: true, imageUrl: '/assets/furniture/window_curtain.png', primaryColor: '#F472B6', secondaryColor: '#FFFDF7', description: '[희귀] 레이스 핑크 커튼이 달린 사랑스러운 창문이에요. (상자 또는 400별 직구)' },

  // ===================== 4. 러그 (7종: 기존 2 PNG + 신규 5종) =====================
  { id: 'rug-star-yellow', name: '반짝 별님 러그', category: 'rug', price: 0, x: 50, y: 76, width: 38, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/rug_star.png', primaryColor: '#FFCE31', secondaryColor: '#FFF8D6', description: '방 중앙을 환하게 밝혀주는 노란 별 모양 기본 러그예요.' },
  { id: 'rug-flower-daisy', name: '포근 하트 러그', category: 'rug', price: 220, x: 50, y: 76, width: 38, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/rug_heart.png', primaryColor: '#FF6B9D', secondaryColor: '#FFE0EC', description: '사랑스러운 핑크 하트 모양의 폭신한 러그예요.' },
  { id: 'rug-paw-mint', name: '발바닥 민트 러그', category: 'rug', price: 160, x: 50, y: 76, width: 36, height: 17, giftBoxExclusive: false, imageUrl: '/assets/furniture/rug_paw.png', primaryColor: '#6EE7B7', secondaryColor: '#FFFFFF', description: '귀여운 펫 발바닥 무늬가 그려진 민트 러그예요.' },
  { id: 'rug-rainbow-oval', name: '무지개 타원 러그', category: 'rug', price: 180, x: 50, y: 76, width: 40, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/rug_rainbow.png', primaryColor: '#FF6B9D', secondaryColor: '#4CC9F0', description: '알록달록 무지개 줄무늬가 들어간 포근한 러그예요.' },
  { id: 'rug-cloud-fluff', name: '구름 몽실 러그', category: 'rug', price: 190, x: 50, y: 76, width: 38, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/rug_cloud.png', primaryColor: '#FFFFFF', secondaryColor: '#BAE6FD', description: '구름 위를 걷는 것처럼 부드러운 하얀 러그예요.' },
  { id: 'rug-clover-green', name: '네잎클로버 러그', category: 'rug', price: 200, x: 50, y: 76, width: 36, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/rug_clover.png', primaryColor: '#52E082', secondaryColor: '#DCFCE7', description: '행운이 가득 찾아올 것 같은 초록 클로버 러그예요.' },
  { id: 'rug-galaxy-swirl', name: '은하수 마법 러그', category: 'rug', price: 400, x: 50, y: 76, width: 40, height: 18, giftBoxExclusive: true, imageUrl: '/assets/furniture/rug_galaxy.png', primaryColor: '#7C3AED', secondaryColor: '#38BDF8', description: '[희귀] 은하수가 소용돌이치는 신비한 러그예요. (상자 또는 400별 직구)' },

  // ===================== 5. 장난감 (15종: 다중 배치 가능! 기존 2 PNG + 신규 13종) =====================
  { id: 'toy-block-tower', name: '나무 블록 성', category: 'toy', price: 180, x: 78, y: 74, width: 17, height: 19, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_blocks.png', primaryColor: '#4CC9F0', secondaryColor: '#FFCE31', description: '알록달록 나무 블록으로 쌓은 귀여운 장난감 성이에요.' },
  { id: 'toy-plush-bear', name: '꿀단지 곰인형', category: 'toy', price: 170, x: 66, y: 72, width: 16, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_plush.png', primaryColor: '#C68B59', secondaryColor: '#FF6B9D', description: '리본을 맨 귀엽고 포근한 곰돌이 인형이에요.' },
  { id: 'toy-rainbow-ball', name: '알록달록 볼풀장', category: 'toy', price: 180, x: 42, y: 80, width: 20, height: 16, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_ballpit.png', primaryColor: '#FF595E', secondaryColor: '#FFCF33', description: '알록달록 공이 가득한 신나는 미니 볼풀장이에요.' },
  { id: 'toy-mini-slide', name: '미니 미끄럼틀', category: 'toy', price: 220, x: 80, y: 66, width: 20, height: 20, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_slide.png', primaryColor: '#FF944D', secondaryColor: '#4CC9F0', description: '슈웅~ 펫들이 신나게 타는 미니 미끄럼틀이에요.' },
  { id: 'toy-trampoline', name: '점핑 트램펄린', category: 'toy', price: 210, x: 58, y: 80, width: 18, height: 15, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_trampoline.png', primaryColor: '#4CC9F0', secondaryColor: '#FF6B9D', description: '폴짝폴짝 하늘 높이 뛰는 동그란 트램펄린이에요.' },
  { id: 'toy-train', name: '칙칙폭폭 장난감 기차', category: 'toy', price: 190, x: 34, y: 82, width: 18, height: 14, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_train.png', primaryColor: '#EF4444', secondaryColor: '#FFCF33', description: '알록달록 나무로 만든 귀여운 장난감 기차예요.' },
  { id: 'toy-easel', name: '스케치북 화가 이젤', category: 'toy', price: 180, x: 84, y: 68, width: 16, height: 20, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_easel.png', primaryColor: '#D97706', secondaryColor: '#FFFDF7', description: '예쁜 그림을 그릴 수 있는 꼬마 화가 이젤이에요.' },
  { id: 'toy-piano', name: '반짝 미니 피아노', category: 'toy', price: 230, x: 74, y: 64, width: 18, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_piano.png', primaryColor: '#FF6B9D', secondaryColor: '#FFFDF7', description: '딩동댕~ 맑은 소리가 나는 미니 피아노 건반이에요.' },
  { id: 'toy-plant-pot', name: '새싹 작은 화분', category: 'toy', price: 150, x: 14, y: 66, width: 13, height: 17, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_plant.png', primaryColor: '#52E082', secondaryColor: '#D97706', description: '방 공기를 상쾌하게 해 주는 귀여운 초록 화분이에요.' },
  { id: 'toy-mini-teepee', name: '인디언 미니 텐트', category: 'toy', price: 210, x: 82, y: 64, width: 19, height: 21, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_teepee.png', primaryColor: '#FDE68A', secondaryColor: '#4CC9F0', description: '숨바꼭질하기 딱 좋은 아기자기한 놀이 텐트예요.' },
  { id: 'toy-rocket', name: '우주 로켓 모형', category: 'toy', price: 220, x: 76, y: 72, width: 15, height: 20, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_rocket.png', primaryColor: '#FF595E', secondaryColor: '#4CC9F0', description: '금방이라도 우주로 날아갈 것 같은 멋진 로켓이에요.' },
  { id: 'toy-fishing', name: '자석 낚시 놀이', category: 'toy', price: 170, x: 46, y: 83, width: 17, height: 14, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_fishing.png', primaryColor: '#38BDF8', secondaryColor: '#FFCF33', description: '물고기 친구들을 낚아 올리는 재미있는 낚시 놀이예요.' },
  { id: 'toy-dino-doll', name: '꼬마 공룡 인형', category: 'toy', price: 180, x: 62, y: 78, width: 15, height: 17, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_dino_plush.png', primaryColor: '#52E082', secondaryColor: '#FFCF33', description: '말랑말랑 귀엽게 웃고 있는 꼬마 공룡 인형이에요.' },
  { id: 'toy-star-lamp', name: '별빛 무드등', category: 'toy', price: 200, x: 30, y: 64, width: 14, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/toy_moodlamp.png', primaryColor: '#FFCF33', secondaryColor: '#FEF08A', description: '방 안을 은은하게 비춰 주는 별 모양 무드등이에요.' },
  { id: 'toy-cushion-sofa', name: '말랑 쿠션 소파', category: 'toy', price: 400, x: 50, y: 62, width: 21, height: 16, giftBoxExclusive: true, imageUrl: '/assets/furniture/toy_sofa.png', primaryColor: '#A78BFA', secondaryColor: '#EDE9FE', description: '[희귀] 펫 친구들이 나란히 앉는 쿠션 소파예요. (상자 또는 400별 직구)' },

  // ===================== 6. 벽장식 (8종: 다중 배치 가능! 기존 2 PNG + 신규 6종) =====================
  { id: 'wall-star-garland', name: '별·달 파티 가랜드', category: 'wall', price: 150, x: 52, y: 14, width: 32, height: 14, giftBoxExclusive: false, imageUrl: '/assets/furniture/wall_garland.png', primaryColor: '#FFCE31', secondaryColor: '#FF6B9D', description: '방 분위기를 축제처럼 만들어 주는 별과 달 가랜드예요.' },
  { id: 'wall-sun-clock', name: '웃는 해님 벽시계', category: 'wall', price: 170, x: 66, y: 26, width: 15, height: 18, giftBoxExclusive: false, imageUrl: '/assets/furniture/wall_clock.png', primaryColor: '#FFCE31', secondaryColor: '#FF924C', description: '째깍째깍 공부 시간을 알려주는 웃는 해님 시계예요.' },
  { id: 'wall-world-map', name: '세계지도 탐험 포스터', category: 'wall', price: 190, x: 46, y: 28, width: 22, height: 17, giftBoxExclusive: false, imageUrl: '/assets/furniture/wall_map.png', primaryColor: '#7DD3FC', secondaryColor: '#52E082', description: '세계 여러 나라가 알록달록 그려진 탐험 지도예요.' },
  { id: 'wall-constellation', name: '반짝 별자리 액자', category: 'wall', price: 200, x: 78, y: 28, width: 16, height: 19, giftBoxExclusive: false, imageUrl: '/assets/furniture/wall_stars.png', primaryColor: '#312E81', secondaryColor: '#FFCF33', description: '밤하늘의 신비한 별자리가 담긴 고급 액자예요.' },
  { id: 'wall-cloud-shelf', name: '구름 벽선반', category: 'wall', price: 180, x: 36, y: 34, width: 20, height: 13, giftBoxExclusive: false, imageUrl: '/assets/furniture/wall_shelf.png', primaryColor: '#FFFFFF', secondaryColor: '#93C5FD', description: '작은 소품을 올려두는 귀여운 구름 모양 선반이에요.' },
  { id: 'wall-rainbow-sticker', name: '무지개 벽 스티커', category: 'wall', price: 160, x: 54, y: 30, width: 21, height: 15, giftBoxExclusive: false, imageUrl: '/assets/furniture/wall_rainbow.png', primaryColor: '#FF6B9D', secondaryColor: '#FFCF33', description: '벽면을 화사하게 꾸며 주는 파스텔 무지개 스티커예요.' },
  { id: 'wall-chalkboard', name: '꼬마 칠판 보드', category: 'wall', price: 210, x: 62, y: 30, width: 20, height: 16, giftBoxExclusive: false, imageUrl: '', primaryColor: '#15803D', secondaryColor: '#D97706', description: '오늘 공부할 목표를 적어 두는 초록 칠판이에요.' },
  { id: 'wall-heart-wreath', name: '꽃잎 하트 리스', category: 'wall', price: 400, x: 42, y: 24, width: 16, height: 18, giftBoxExclusive: true, imageUrl: '/assets/furniture/wall_wreath.png', primaryColor: '#FF6B9D', secondaryColor: '#52E082', description: '[희귀] 예쁜 꽃잎으로 엮은 하트 모양 리스예요. (상자 또는 400별 직구)' },
];

/** ID 기준 빠른 조회 맵 */
export const DECOR_ITEM_MAP: Record<string, DecorItem> = Object.fromEntries(
  DECOR_ITEMS.map((item) => [item.id, item]),
);

/** ID로 꾸미기 아이템 조회 */
export function getDecorItemById(id: string | null | undefined): DecorItem | undefined {
  if (!id) return undefined;
  return DECOR_ITEM_MAP[id];
}

/** 선물 상자 뽑기 풀 (기본 보유 4종 제외 57종) */
export const GIFT_BOX_POOL: DecorItem[] = DECOR_ITEMS.filter(
  (item) => !DEFAULT_OWNED_DECOR_IDS.includes(item.id),
);

/**
 * 튜토리얼 환영 선물용 기본 방 아이템 1종 자동 선정
 * - 방 배경 테마(theme)·상자 전용 희귀·최초 기본 배치 4종을 제외한 배치형 가구·소품 중
 *   가장 가격이 낮고 기본 등급인 아이템 1종을 동적 선정한다.
 */
export function getDefaultWelcomeDecorItem(): DecorItem {
  const candidates = DECOR_ITEMS.filter(
    (item) =>
      item.category !== 'theme' &&
      item.category !== 'accessory' &&
      !item.giftBoxExclusive &&
      !DEFAULT_OWNED_DECOR_IDS.includes(item.id) &&
      item.price > 0,
  );
  const sorted = [...candidates].sort((a, b) => {
    if (a.price !== b.price) return a.price - b.price;
    // 동률 최저가 중 장난감/벽장식 소품 우선 (기존 기본 가구를 덮지 않고 바로 추가 배치 가능)
    const rank = (cat: DecorCategory) => (cat === 'toy' ? 0 : cat === 'wall' ? 1 : 2);
    return rank(a.category) - rank(b.category);
  });
  return sorted[0] ?? DECOR_ITEMS.find((item) => item.category !== 'theme') ?? DECOR_ITEMS[0];
}

// 바탕화면 설정을 불러오는 곳은 이 파일 하나뿐입니다.
// 지금(1안)은 data/desktop.json 파일을 읽습니다.
// 나중에 2안(관리자 로그인 + 데이터베이스)으로 바꿀 때는
// loadDesktop() 안쪽만 데이터베이스를 읽도록 고치면 되고,
// 화면을 그리는 app.js는 손대지 않아도 됩니다.

export async function loadDesktop() {
  const res = await fetch('data/desktop.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`desktop.json을 불러오지 못했어요 (${res.status})`);
  return normalize(await res.json());
}

// 빠진 값을 채워서 화면 코드가 항상 같은 모양의 데이터를 받게 합니다.
function normalize(data) {
  const icons = (data.icons || []).map((icon, i) => ({
    order: i + 1,
    hidden: false,
    action: 'none',
    tilt: 0,
    ...icon,
  }));
  icons.sort((a, b) => a.order - b.order);

  return {
    site: { name: '', title: 'Portfolio', email: '', ...(data.site || {}) },
    menu: data.menu || [],
    wallpaper: data.wallpaper || { type: 'color', value: '#6aaaf0' },
    wallpaperPresets: data.wallpaperPresets || [],
    icons,
    windows: data.windows || {},
    features: { adminPreview: false, ...(data.features || {}) },
  };
}

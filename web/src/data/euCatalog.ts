export type DestCluster = 'NORTH_EUROPE' | 'WEST_MED' | 'EAST_CENTRAL_MED';

export interface PortHub {
  code: string;
  name: string;
  coord: [number, number]; // [lon, lat]
  cluster?: DestCluster;
  inlandKm?: number; // For landlocked sea gateway -> capital
  feederAddUsd?: number; // For Vietnam regional feeder ports
  noteVi?: string;
  noteEn?: string;
}

export const VN_SEAPORTS: PortHub[] = [
  { code: 'VNSGN', name: 'Cát Lái / Cái Mép – Thị Vải (HCM)', coord: [107.01, 10.50], feederAddUsd: 0, noteVi: 'Cảng nước sâu tuyến mẹ đi thẳng EU', noteEn: 'Deep-sea mother-vessel hub to EU' },
  { code: 'VNHPH', name: 'Hải Phòng (Lạch Huyện)', coord: [106.76, 20.86], feederAddUsd: 200, noteVi: 'Cửa ngõ miền Bắc (+feeder)', noteEn: 'Northern gateway (+feeder)' },
  { code: 'VNDAD', name: 'Đà Nẵng (Tiên Sa)', coord: [108.22, 16.10], feederAddUsd: 180, noteVi: 'Cửa ngõ miền Trung (+feeder)', noteEn: 'Central gateway (+feeder)' },
  { code: 'VNUIH', name: 'Quy Nhơn (Bình Định)', coord: [109.25, 13.77], feederAddUsd: 190, noteVi: 'Trung tâm xuất cá ngừ đại dương', noteEn: 'Major oceanic tuna export hub' },
  { code: 'VNVCA', name: 'Cần Thơ / Mỹ Thới (ĐBSCL)', coord: [105.78, 10.04], feederAddUsd: 160, noteVi: 'Trung chuyển sà lan cá tra & tôm', noteEn: 'Mekong Delta barge hub (Pangasius & shrimp)' },
];

export const VN_AIRPORTS: PortHub[] = [
  { code: 'SGN', name: 'Tân Sơn Nhất – TP.HCM (SGN)', coord: [106.66, 10.82], noteVi: 'Trung tâm hàng không lạnh lớn nhất VN', noteEn: 'Largest perishable air cargo hub in VN' },
  { code: 'HAN', name: 'Nội Bài – Hà Nội (HAN)', coord: [105.81, 21.22], noteVi: 'Tuyến bay thẳng Frankfurt / Paris', noteEn: 'Direct wide-body freighters to FRA / CDG' },
  { code: 'DAD', name: 'Đà Nẵng (DAD)', coord: [108.20, 16.04], noteVi: 'Chuyển tải qua Doha / Singapore / SGN', noteEn: 'Connecting via DOH / SIN / SGN' },
  { code: 'CXR', name: 'Cam Ranh – Khánh Hòa (CXR)', coord: [109.22, 11.99], noteVi: 'Xuất cá ngừ tươi & giáp xác Nam Trung Bộ', noteEn: 'Fresh tuna & crustaceans hub' },
];

export interface EuMemberCountry {
  iso3: string;
  iso2: string;
  nameEn: string;
  nameVi: string;
  cluster: DestCluster;
  gatewayPort: string; // Default summary label
  landlocked: boolean;
  inlandKm: number;
  capitalCoord?: [number, number];
  foodVatPct: number;
  seaports: PortHub[];
  airports: PortHub[];
}

export const EU27_COUNTRIES: EuMemberCountry[] = [
  {
    iso3: 'NLD', iso2: 'NL', nameEn: 'Netherlands', nameVi: 'Hà Lan', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Rotterdam (NLRTM)', landlocked: false, inlandKm: 0, foodVatPct: 9.0,
    seaports: [
      { code: 'NLRTM', name: 'Rotterdam (NLRTM)', coord: [4.48, 51.92], cluster: 'NORTH_EUROPE', noteVi: 'Cảng container lạnh & BCP thủy sản số 1 EU', noteEn: '#1 EU reefer & fishery BCP seaport' },
    ],
    airports: [
      { code: 'AMS', name: 'Amsterdam Schiphol (AMS)', coord: [4.76, 52.31], noteVi: 'Cửa ngõ hàng không thủy sản tươi lớn nhất EU (NVWA BCP)', noteEn: 'Leading EU perishable seafood air hub (NVWA BCP)' },
    ],
  },
  {
    iso3: 'DEU', iso2: 'DE', nameEn: 'Germany', nameVi: 'Đức', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Hamburg (DEHAM)', landlocked: false, inlandKm: 0, foodVatPct: 7.0,
    seaports: [
      { code: 'DEHAM', name: 'Hamburg (DEHAM)', coord: [9.99, 53.55], cluster: 'NORTH_EUROPE', noteVi: 'Cảng trung tâm Bắc Âu & Đông Âu', noteEn: 'Major North & Central Europe hub' },
      { code: 'DEBRV', name: 'Bremerhaven (DEBRV)', coord: [8.58, 53.54], cluster: 'NORTH_EUROPE', noteVi: 'Cảng chuyên sâu container lạnh & thủy sản Đức', noteEn: 'Germany specialist reefer & seafood port' },
    ],
    airports: [
      { code: 'FRA', name: 'Frankfurt Airport (FRA)', coord: [8.57, 50.03], noteVi: 'Perishable Center Frankfurt — kho lạnh hàng không số 1 EU', noteEn: 'Perishable Center Frankfurt — Europe #1 cold air hub' },
      { code: 'MUC', name: 'Munich Airport (MUC)', coord: [11.79, 48.35], noteVi: 'BCP thủy sản miền Nam Đức', noteEn: 'Southern Germany fishery BCP airport' },
    ],
  },
  {
    iso3: 'BEL', iso2: 'BE', nameEn: 'Belgium', nameVi: 'Bỉ', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Antwerp (BEANR)', landlocked: false, inlandKm: 0, foodVatPct: 6.0,
    seaports: [
      { code: 'BEANR', name: 'Antwerp (BEANR)', coord: [4.40, 51.22], cluster: 'NORTH_EUROPE' },
      { code: 'BEZEE', name: 'Zeebrugge (BEZEE)', coord: [3.20, 51.33], cluster: 'NORTH_EUROPE', noteVi: 'Cảng lạnh & hải sản ven biển Bỉ', noteEn: 'Belgian coastal reefer & seafood port' },
    ],
    airports: [
      { code: 'BRU', name: 'Brussels Airport (BRU)', coord: [4.48, 50.90], noteVi: 'Trung tâm hàng lạnh & dược phẩm/thủy sản', noteEn: 'Major cold-chain & perishable cargo hub' },
      { code: 'LGG', name: 'Liège Airport (LGG)', coord: [5.44, 50.64], noteVi: 'Sân bay chuyên vận tải hàng hóa (Freighter hub)', noteEn: 'Dedicated all-cargo freighter hub' },
    ],
  },
  {
    iso3: 'FRA', iso2: 'FR', nameEn: 'France', nameVi: 'Pháp', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Le Havre (FRLEH)', landlocked: false, inlandKm: 180, capitalCoord: [2.35, 48.86], foodVatPct: 5.5,
    seaports: [
      { code: 'FRLEH', name: 'Le Havre (FRLEH)', coord: [0.11, 49.49], cluster: 'NORTH_EUROPE', noteVi: 'Cửa ngõ biển chính đi Paris / Bắc Pháp', noteEn: 'Primary sea gateway for Paris & Northern France' },
      { code: 'FRFOS', name: 'Fos-sur-Mer / Marseille (FRFOS)', coord: [4.89, 43.41], cluster: 'WEST_MED', noteVi: 'Cửa ngõ Địa Trung Hải miền Nam Pháp', noteEn: 'Mediterranean gateway for Southern France' },
      { code: 'FRDKK', name: 'Dunkirk (FRDKK)', coord: [2.37, 51.05], cluster: 'NORTH_EUROPE' },
    ],
    airports: [
      { code: 'CDG', name: 'Paris Charles de Gaulle (CDG)', coord: [2.55, 49.01], noteVi: 'Hub hàng không lạnh lớn tại Pháp (Rungis market)', noteEn: 'Major French perishable hub serving Rungis market' },
    ],
  },
  {
    iso3: 'ESP', iso2: 'ES', nameEn: 'Spain', nameVi: 'Tây Ban Nha', cluster: 'WEST_MED',
    gatewayPort: 'Vigo (ESVGO)', landlocked: false, inlandKm: 0, foodVatPct: 10.0,
    seaports: [
      { code: 'ESVGO', name: 'Vigo (ESVGO)', coord: [-8.72, 42.24], cluster: 'WEST_MED', noteVi: 'Cảng cá ngừ & mực bạch tuộc số 1 Châu Âu', noteEn: 'Europe #1 tuna & cephalopod processing port' },
      { code: 'ESVLC', name: 'Valencia (ESVLC)', coord: [-0.32, 39.47], cluster: 'WEST_MED' },
      { code: 'ESBCN', name: 'Barcelona (ESBCN)', coord: [2.17, 41.35], cluster: 'WEST_MED' },
      { code: 'ESALG', name: 'Algeciras (ESALG)', coord: [-5.45, 36.13], cluster: 'WEST_MED' },
    ],
    airports: [
      { code: 'MAD', name: 'Madrid-Barajas (MAD)', coord: [-3.57, 40.47], noteVi: 'Cửa ngõ hàng không thủy sản tới Mercamadrid', noteEn: 'Air cargo gateway to Mercamadrid seafood market' },
      { code: 'BCN', name: 'Barcelona-El Prat (BCN)', coord: [2.08, 41.30] },
    ],
  },
  {
    iso3: 'ITA', iso2: 'IT', nameEn: 'Italy', nameVi: 'Ý', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Genoa (ITGOA)', landlocked: false, inlandKm: 0, foodVatPct: 10.0,
    seaports: [
      { code: 'ITGOA', name: 'Genoa (ITGOA)', coord: [8.93, 44.41], cluster: 'EAST_CENTRAL_MED', noteVi: 'Cảng thủy sản chính miền Bắc Ý', noteEn: 'Primary Northern Italy seafood port' },
      { code: 'ITSPE', name: 'La Spezia (ITSPE)', coord: [9.82, 44.10], cluster: 'EAST_CENTRAL_MED' },
      { code: 'ITTRS', name: 'Trieste (ITTRS)', coord: [13.77, 45.65], cluster: 'EAST_CENTRAL_MED', noteVi: 'Cửa ngõ Adriatic đi Trung Âu', noteEn: 'Adriatic gateway to Central Europe' },
      { code: 'ITNAP', name: 'Naples (ITNAP)', coord: [14.27, 40.84], cluster: 'EAST_CENTRAL_MED' },
    ],
    airports: [
      { code: 'MXP', name: 'Milan Malpensa (MXP)', coord: [8.72, 45.63], noteVi: 'Sân bay hàng hóa lạnh lớn nhất Ý', noteEn: 'Italy largest air cargo & perishable airport' },
      { code: 'FCO', name: 'Rome Fiumicino (FCO)', coord: [12.25, 41.80] },
    ],
  },
  {
    iso3: 'PRT', iso2: 'PT', nameEn: 'Portugal', nameVi: 'Bồ Đào Nha', cluster: 'WEST_MED',
    gatewayPort: 'Sines (PTSIE)', landlocked: false, inlandKm: 120, foodVatPct: 6.0,
    seaports: [
      { code: 'PTSIE', name: 'Sines (PTSIE)', coord: [-8.87, 37.95], cluster: 'WEST_MED' },
      { code: 'PTLIS', name: 'Lisbon (PTLIS)', coord: [-9.14, 38.71], cluster: 'WEST_MED' },
      { code: 'PTLEI', name: 'Leixões / Porto (PTLEI)', coord: [-8.70, 41.18], cluster: 'WEST_MED' },
    ],
    airports: [{ code: 'LIS', name: 'Lisbon Airport (LIS)', coord: [-9.13, 38.77] }],
  },
  {
    iso3: 'DNK', iso2: 'DK', nameEn: 'Denmark', nameVi: 'Đan Mạch', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Aarhus (DKAAR)', landlocked: false, inlandKm: 0, foodVatPct: 25.0,
    seaports: [
      { code: 'DKAAR', name: 'Aarhus (DKAAR)', coord: [10.21, 56.16], cluster: 'NORTH_EUROPE' },
      { code: 'DKCPH', name: 'Copenhagen (DKCPH)', coord: [12.60, 55.71], cluster: 'NORTH_EUROPE' },
    ],
    airports: [{ code: 'CPH', name: 'Copenhagen Airport (CPH)', coord: [12.65, 55.62] }],
  },
  {
    iso3: 'SWE', iso2: 'SE', nameEn: 'Sweden', nameVi: 'Thụy Điển', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Gothenburg (SEGOT)', landlocked: false, inlandKm: 0, foodVatPct: 12.0,
    seaports: [{ code: 'SEGOT', name: 'Gothenburg (SEGOT)', coord: [11.97, 57.71], cluster: 'NORTH_EUROPE' }],
    airports: [{ code: 'ARN', name: 'Stockholm Arlanda (ARN)', coord: [17.92, 59.65] }],
  },
  {
    iso3: 'POL', iso2: 'PL', nameEn: 'Poland', nameVi: 'Ba Lan', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Gdansk (PLGDN)', landlocked: false, inlandKm: 320, capitalCoord: [21.01, 52.23], foodVatPct: 5.0,
    seaports: [
      { code: 'PLGDN', name: 'Gdansk Deepwater (PLGDN)', coord: [18.65, 54.35], cluster: 'NORTH_EUROPE' },
      { code: 'PLGDY', name: 'Gdynia (PLGDY)', coord: [18.55, 54.53], cluster: 'NORTH_EUROPE' },
    ],
    airports: [{ code: 'WAW', name: 'Warsaw Chopin (WAW)', coord: [20.97, 52.17] }],
  },
  {
    iso3: 'IRL', iso2: 'IE', nameEn: 'Ireland', nameVi: 'Ireland', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Dublin (IEDUB)', landlocked: false, inlandKm: 0, foodVatPct: 0.0,
    seaports: [
      { code: 'IEDUB', name: 'Dublin (IEDUB)', coord: [-6.21, 53.35], cluster: 'NORTH_EUROPE' },
      { code: 'IEORK', name: 'Cork (IEORK)', coord: [-8.33, 51.85], cluster: 'NORTH_EUROPE' },
    ],
    airports: [{ code: 'DUB', name: 'Dublin Airport (DUB)', coord: [-6.27, 53.42] }],
  },
  {
    iso3: 'FIN', iso2: 'FI', nameEn: 'Finland', nameVi: 'Phần Lan', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Helsinki (FIHEL)', landlocked: false, inlandKm: 0, foodVatPct: 14.0,
    seaports: [{ code: 'FIHEL', name: 'Helsinki Vuosaari (FIHEL)', coord: [25.19, 60.21], cluster: 'NORTH_EUROPE' }],
    airports: [{ code: 'HEL', name: 'Helsinki-Vantaa (HEL)', coord: [24.96, 60.32] }],
  },
  {
    iso3: 'GRC', iso2: 'GR', nameEn: 'Greece', nameVi: 'Hy Lạp', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Piraeus (GRPIR)', landlocked: false, inlandKm: 0, foodVatPct: 13.0,
    seaports: [
      { code: 'GRPIR', name: 'Piraeus (GRPIR)', coord: [23.65, 37.94], cluster: 'EAST_CENTRAL_MED' },
      { code: 'GRSKG', name: 'Thessaloniki (GRSKG)', coord: [22.93, 40.63], cluster: 'EAST_CENTRAL_MED' },
    ],
    airports: [{ code: 'ATH', name: 'Athens Airport (ATH)', coord: [23.94, 37.94] }],
  },
  {
    iso3: 'SVN', iso2: 'SI', nameEn: 'Slovenia', nameVi: 'Slovenia', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Koper (SIKOP)', landlocked: false, inlandKm: 0, foodVatPct: 9.5,
    seaports: [{ code: 'SIKOP', name: 'Koper (SIKOP)', coord: [13.73, 45.55], cluster: 'EAST_CENTRAL_MED' }],
    airports: [{ code: 'LJU', name: 'Ljubljana Airport (LJU)', coord: [14.46, 46.22] }],
  },
  {
    iso3: 'HRV', iso2: 'HR', nameEn: 'Croatia', nameVi: 'Croatia', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Rijeka (HRRJK)', landlocked: false, inlandKm: 110, foodVatPct: 5.0,
    seaports: [{ code: 'HRRJK', name: 'Rijeka (HRRJK)', coord: [14.44, 45.33], cluster: 'EAST_CENTRAL_MED' }],
    airports: [{ code: 'ZAG', name: 'Zagreb Airport (ZAG)', coord: [16.07, 45.74] }],
  },
  {
    iso3: 'ROU', iso2: 'RO', nameEn: 'Romania', nameVi: 'Romania', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Constanta (ROCND)', landlocked: false, inlandKm: 225, foodVatPct: 9.0,
    seaports: [{ code: 'ROCND', name: 'Constanta (ROCND)', coord: [28.65, 44.17], cluster: 'EAST_CENTRAL_MED' }],
    airports: [{ code: 'OTP', name: 'Bucharest Otopeni (OTP)', coord: [26.08, 44.57] }],
  },
  {
    iso3: 'BGR', iso2: 'BG', nameEn: 'Bulgaria', nameVi: 'Bulgaria', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Varna (BGVAR)', landlocked: false, inlandKm: 360, foodVatPct: 20.0,
    seaports: [{ code: 'BGVAR', name: 'Varna (BGVAR)', coord: [27.91, 43.21], cluster: 'EAST_CENTRAL_MED' }],
    airports: [{ code: 'SOF', name: 'Sofia Airport (SOF)', coord: [23.41, 42.69] }],
  },
  {
    iso3: 'LTU', iso2: 'LT', nameEn: 'Lithuania', nameVi: 'Litva', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Klaipeda (LTKLJ)', landlocked: false, inlandKm: 220, foodVatPct: 21.0,
    seaports: [{ code: 'LTKLJ', name: 'Klaipeda (LTKLJ)', coord: [21.13, 55.70], cluster: 'NORTH_EUROPE' }],
    airports: [{ code: 'VNO', name: 'Vilnius Airport (VNO)', coord: [25.29, 54.63] }],
  },
  {
    iso3: 'LVA', iso2: 'LV', nameEn: 'Latvia', nameVi: 'Latvia', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Riga (LVRIX)', landlocked: false, inlandKm: 0, foodVatPct: 21.0,
    seaports: [{ code: 'LVRIX', name: 'Riga (LVRIX)', coord: [24.10, 56.95], cluster: 'NORTH_EUROPE' }],
    airports: [{ code: 'RIX', name: 'Riga Airport (RIX)', coord: [23.97, 56.92] }],
  },
  {
    iso3: 'EST', iso2: 'EE', nameEn: 'Estonia', nameVi: 'Estonia', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Tallinn (EETLL)', landlocked: false, inlandKm: 0, foodVatPct: 22.0,
    seaports: [{ code: 'EETLL', name: 'Tallinn Muuga (EETLL)', coord: [24.95, 59.49], cluster: 'NORTH_EUROPE' }],
    airports: [{ code: 'TLL', name: 'Tallinn Airport (TLL)', coord: [24.83, 59.41] }],
  },
  {
    iso3: 'CYP', iso2: 'CY', nameEn: 'Cyprus', nameVi: 'Síp', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Limassol (CYLMS)', landlocked: false, inlandKm: 0, foodVatPct: 5.0,
    seaports: [{ code: 'CYLMS', name: 'Limassol (CYLMS)', coord: [33.04, 34.67], cluster: 'EAST_CENTRAL_MED' }],
    airports: [{ code: 'LCA', name: 'Larnaca Airport (LCA)', coord: [33.62, 34.88] }],
  },
  {
    iso3: 'MLT', iso2: 'MT', nameEn: 'Malta', nameVi: 'Malta', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Marsaxlokk (MTMAR)', landlocked: false, inlandKm: 0, foodVatPct: 0.0,
    seaports: [{ code: 'MTMAR', name: 'Marsaxlokk (MTMAR)', coord: [14.54, 35.84], cluster: 'EAST_CENTRAL_MED' }],
    airports: [{ code: 'MLA', name: 'Malta Luqa (MLA)', coord: [14.48, 35.86] }],
  },
  // Landlocked EU Member States
  {
    iso3: 'AUT', iso2: 'AT', nameEn: 'Austria', nameVi: 'Áo (Nội địa)', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Koper (SIKOP) → Vienna', landlocked: true, inlandKm: 495, capitalCoord: [16.37, 48.21], foodVatPct: 10.0,
    seaports: [
      { code: 'SIKOP', name: 'Koper (SIKOP) + 495km Truck', coord: [13.73, 45.55], cluster: 'EAST_CENTRAL_MED', inlandKm: 495 },
      { code: 'DEHAM', name: 'Hamburg (DEHAM) + 930km Rail/Truck', coord: [9.99, 53.55], cluster: 'NORTH_EUROPE', inlandKm: 930 },
    ],
    airports: [{ code: 'VIE', name: 'Vienna Airport (VIE)', coord: [16.57, 48.11], noteVi: 'BCP hàng không trực tiếp tại Vienna', noteEn: 'Direct airport BCP in Vienna' }],
  },
  {
    iso3: 'CZE', iso2: 'CZ', nameEn: 'Czechia', nameVi: 'Séc (Nội địa)', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Hamburg (DEHAM) → Prague', landlocked: true, inlandKm: 645, capitalCoord: [14.42, 50.08], foodVatPct: 12.0,
    seaports: [
      { code: 'DEHAM', name: 'Hamburg (DEHAM) + 645km Truck', coord: [9.99, 53.55], cluster: 'NORTH_EUROPE', inlandKm: 645 },
      { code: 'SIKOP', name: 'Koper (SIKOP) + 760km Truck', coord: [13.73, 45.55], cluster: 'EAST_CENTRAL_MED', inlandKm: 760 },
    ],
    airports: [{ code: 'PRG', name: 'Prague Václav Havel (PRG)', coord: [14.26, 50.10] }],
  },
  {
    iso3: 'HUN', iso2: 'HU', nameEn: 'Hungary', nameVi: 'Hungary (Nội địa)', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Koper (SIKOP) → Budapest', landlocked: true, inlandKm: 565, capitalCoord: [19.04, 47.50], foodVatPct: 18.0,
    seaports: [
      { code: 'SIKOP', name: 'Koper (SIKOP) + 565km Truck', coord: [13.73, 45.55], cluster: 'EAST_CENTRAL_MED', inlandKm: 565 },
      { code: 'HRRJK', name: 'Rijeka (HRRJK) + 510km Truck', coord: [14.44, 45.33], cluster: 'EAST_CENTRAL_MED', inlandKm: 510 },
    ],
    airports: [{ code: 'BUD', name: 'Budapest Ferenc Liszt (BUD)', coord: [19.26, 47.44] }],
  },
  {
    iso3: 'SVK', iso2: 'SK', nameEn: 'Slovakia', nameVi: 'Slovakia (Nội địa)', cluster: 'EAST_CENTRAL_MED',
    gatewayPort: 'Koper (SIKOP) → Bratislava', landlocked: true, inlandKm: 550, capitalCoord: [17.11, 48.15], foodVatPct: 10.0,
    seaports: [
      { code: 'SIKOP', name: 'Koper (SIKOP) + 550km Truck', coord: [13.73, 45.55], cluster: 'EAST_CENTRAL_MED', inlandKm: 550 },
      { code: 'DEHAM', name: 'Hamburg (DEHAM) + 980km Truck', coord: [9.99, 53.55], cluster: 'NORTH_EUROPE', inlandKm: 980 },
    ],
    airports: [
      { code: 'VIE', name: 'Vienna Airport (VIE — 60km to Bratislava)', coord: [16.57, 48.11] },
      { code: 'BTS', name: 'Bratislava Airport (BTS)', coord: [17.21, 48.17] },
    ],
  },
  {
    iso3: 'LUX', iso2: 'LU', nameEn: 'Luxembourg', nameVi: 'Luxembourg (Nội địa)', cluster: 'NORTH_EUROPE',
    gatewayPort: 'Antwerp (BEANR) → Luxembourg', landlocked: true, inlandKm: 255, capitalCoord: [6.13, 49.61], foodVatPct: 3.0,
    seaports: [
      { code: 'BEANR', name: 'Antwerp (BEANR) + 255km Truck', coord: [4.40, 51.22], cluster: 'NORTH_EUROPE', inlandKm: 255 },
      { code: 'NLRTM', name: 'Rotterdam (NLRTM) + 335km Truck', coord: [4.48, 51.92], cluster: 'NORTH_EUROPE', inlandKm: 335 },
    ],
    airports: [{ code: 'LUX', name: 'Luxembourg Findel (LUX — Cargolux Hub)', coord: [6.21, 49.62], noteVi: 'Trung tâm vận tải hàng không lạnh hàng đầu EU', noteEn: 'Top European dedicated air cargo hub' }],
  },
];

export type SpeciesCohort = 'tuna' | 'ceph' | 'crab' | 'pangasius' | 'shrimp' | 'tilapia' | 'other_wild' | 'bivalve';
export type TempClass = 'chilled_fresh' | 'frozen' | 'canned_ambient';

export interface SeafoodProduct {
  hs6: string;
  nameEn: string;
  nameVi: string;
  cohort: SpeciesCohort;
  isWild: boolean;
  sourceTag: 'verified_ver4' | 'extended_ch03_16';
  mfnTariffPct: number;
  evfta2026Pct: number;
  evftaFallbackCapPct?: number;
  hasTrq?: boolean;
  aseanCumulation?: boolean;
  aveIuuPct: number;
  tempClass: TempClass;
  maxSafeTotalDays: number;
  histamineRisk?: boolean;
  spsBivalveRisk?: boolean;
  refFobUsdPerTon: number;
}

export const SEAFOOD_CATALOG: SeafoodProduct[] = [
  // VER4 WILD-CAUGHT MARINE (19 HS6)
  { hs6: '160414', nameEn: 'Prepared/preserved canned tuna & skipjack', nameVi: 'Cá ngừ đóng hộp / chế biến (có TRQ 11.500 tấn)', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 24.0, evfta2026Pct: 20.5, evftaFallbackCapPct: 20.5, hasTrq: true, aveIuuPct: 20.57, tempClass: 'canned_ambient', maxSafeTotalDays: 180, histamineRisk: true, refFobUsdPerTon: 5200 },
  { hs6: '030487', nameEn: 'Frozen tuna fillets & loins', nameVi: 'Phi-lê / loin cá ngừ đông lạnh', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 18.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'frozen', maxSafeTotalDays: 60, histamineRisk: true, refFobUsdPerTon: 7400 },
  { hs6: '030342', nameEn: 'Frozen yellowfin tuna (whole)', nameVi: 'Cá ngừ vây vàng đông lạnh nguyên con', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 22.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'frozen', maxSafeTotalDays: 60, histamineRisk: true, refFobUsdPerTon: 4800 },
  { hs6: '030343', nameEn: 'Frozen skipjack tuna (whole)', nameVi: 'Cá ngừ vằn đông lạnh nguyên con', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 22.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'frozen', maxSafeTotalDays: 60, histamineRisk: true, refFobUsdPerTon: 3200 },
  { hs6: '030341', nameEn: 'Frozen albacore / longfinned tuna', nameVi: 'Cá ngừ vây dài đông lạnh', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 22.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'frozen', maxSafeTotalDays: 60, histamineRisk: true, refFobUsdPerTon: 4600 },
  { hs6: '030232', nameEn: 'Fresh or chilled yellowfin tuna', nameVi: 'Cá ngừ vây vàng tươi / ướp lạnh', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 22.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, histamineRisk: true, refFobUsdPerTon: 9800 },
  { hs6: '030231', nameEn: 'Fresh or chilled albacore tuna', nameVi: 'Cá ngừ vây dài tươi / ướp lạnh', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 22.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, histamineRisk: true, refFobUsdPerTon: 9200 },
  { hs6: '030233', nameEn: 'Fresh or chilled skipjack tuna', nameVi: 'Cá ngừ vằn tươi / ướp lạnh', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 22.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, histamineRisk: true, refFobUsdPerTon: 6500 },
  { hs6: '030234', nameEn: 'Fresh or chilled bigeye tuna', nameVi: 'Cá ngừ mắt to tươi / ướp lạnh', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 22.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, histamineRisk: true, refFobUsdPerTon: 10500 },
  { hs6: '030235', nameEn: 'Fresh or chilled bluefin tuna', nameVi: 'Cá ngừ vây xanh tươi / ướp lạnh', cohort: 'tuna', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 22.0, evfta2026Pct: 0.0, aveIuuPct: 20.57, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, histamineRisk: true, refFobUsdPerTon: 16000 },

  { hs6: '030749', nameEn: 'Frozen/dried/salted cuttlefish & squid', nameVi: 'Mực nang / mực ống đông lạnh, khô', cohort: 'ceph', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 10.78, tempClass: 'frozen', maxSafeTotalDays: 70, refFobUsdPerTon: 6900 },
  { hs6: '030759', nameEn: 'Frozen/dried/salted octopus', nameVi: 'Bạch tuộc đông lạnh, khô', cohort: 'ceph', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 10.78, tempClass: 'frozen', maxSafeTotalDays: 70, refFobUsdPerTon: 6400 },
  { hs6: '160554', nameEn: 'Prepared/preserved cuttlefish & squid', nameVi: 'Mực chế biến / đóng gói (Cộng gộp ASEAN)', cohort: 'ceph', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 20.0, evfta2026Pct: 0.0, aseanCumulation: true, aveIuuPct: 10.78, tempClass: 'frozen', maxSafeTotalDays: 75, refFobUsdPerTon: 8200 },
  { hs6: '160555', nameEn: 'Prepared/preserved octopus', nameVi: 'Bạch tuộc chế biến (Cộng gộp ASEAN)', cohort: 'ceph', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 20.0, evfta2026Pct: 0.0, aseanCumulation: true, aveIuuPct: 10.78, tempClass: 'frozen', maxSafeTotalDays: 75, refFobUsdPerTon: 7900 },
  { hs6: '030741', nameEn: 'Live, fresh or chilled cuttlefish & squid', nameVi: 'Mực tươi sống / ướp lạnh', cohort: 'ceph', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 10.78, tempClass: 'chilled_fresh', maxSafeTotalDays: 6, refFobUsdPerTon: 8500 },
  { hs6: '030751', nameEn: 'Live, fresh or chilled octopus', nameVi: 'Bạch tuộc tươi sống / ướp lạnh', cohort: 'ceph', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 10.78, tempClass: 'chilled_fresh', maxSafeTotalDays: 6, refFobUsdPerTon: 8100 },

  { hs6: '030614', nameEn: 'Frozen marine crabs', nameVi: 'Cua / ghẹ biển đông lạnh', cohort: 'crab', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 7.5, evfta2026Pct: 0.0, aveIuuPct: 21.19, tempClass: 'frozen', maxSafeTotalDays: 55, refFobUsdPerTon: 11200 },
  { hs6: '160510', nameEn: 'Prepared/preserved crab meat (pasteurized/canned)', nameVi: 'Thịt cua / ghẹ chế biến, thanh trùng', cohort: 'crab', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 21.19, tempClass: 'chilled_fresh', maxSafeTotalDays: 14, refFobUsdPerTon: 18500 },
  { hs6: '030624', nameEn: 'Live, fresh or chilled marine crabs', nameVi: 'Cua / ghẹ biển tươi sống', cohort: 'crab', isWild: true, sourceTag: 'verified_ver4', mfnTariffPct: 7.5, evfta2026Pct: 0.0, aveIuuPct: 21.19, tempClass: 'chilled_fresh', maxSafeTotalDays: 4, refFobUsdPerTon: 14500 },

  // VER4 EXEMPT FARMED AQUACULTURE (14 HS6)
  { hs6: '030617', nameEn: 'Frozen warm-water shrimp (Vannamei / Black Tiger)', nameVi: 'Tôm thẻ chân trắng / tôm sú đông lạnh (Nuôi trồng)', cohort: 'shrimp', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 12.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 75, refFobUsdPerTon: 9400 },
  { hs6: '160521', nameEn: 'Prepared/preserved shrimp (non-airtight)', nameVi: 'Tôm chế biến / hấp chín không đóng kín (Nuôi trồng)', cohort: 'shrimp', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 20.0, evfta2026Pct: 2.5, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 75, refFobUsdPerTon: 11600 },
  { hs6: '160529', nameEn: 'Prepared/preserved shrimp (airtight)', nameVi: 'Tôm chế biến đóng hộp / túi kín (Nuôi trồng)', cohort: 'shrimp', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 20.0, evfta2026Pct: 2.5, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 90, refFobUsdPerTon: 12100 },
  { hs6: '030636', nameEn: 'Live/fresh/chilled warm-water shrimp', nameVi: 'Tôm tươi / ướp lạnh (Nuôi trồng)', cohort: 'shrimp', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 12.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'chilled_fresh', maxSafeTotalDays: 6, refFobUsdPerTon: 10800 },

  { hs6: '030462', nameEn: 'Frozen Pangasius catfish fillets', nameVi: 'Phi-lê cá tra / basa đông lạnh (Nuôi trồng)', cohort: 'pangasius', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 5.5, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 80, refFobUsdPerTon: 3150 },
  { hs6: '030324', nameEn: 'Frozen whole Pangasius catfish', nameVi: 'Cá tra nguyên con đông lạnh (Nuôi trồng)', cohort: 'pangasius', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 80, refFobUsdPerTon: 2450 },
  { hs6: '030432', nameEn: 'Fresh/chilled Pangasius fillets', nameVi: 'Phi-lê cá tra tươi / ướp lạnh (Nuôi trồng)', cohort: 'pangasius', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 9.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, refFobUsdPerTon: 4200 },
  { hs6: '030452', nameEn: 'Other fresh freshwater catfish meat', nameVi: 'Thịt cá tra tươi khác (Nuôi trồng)', cohort: 'pangasius', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, refFobUsdPerTon: 3800 },
  { hs6: '030272', nameEn: 'Fresh/chilled whole Pangasius catfish', nameVi: 'Cá tra nguyên con tươi (Nuôi trồng)', cohort: 'pangasius', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, refFobUsdPerTon: 2900 },

  { hs6: '030461', nameEn: 'Frozen Tilapia fillets', nameVi: 'Phi-lê cá rô phi đông lạnh (Nuôi trồng)', cohort: 'tilapia', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 9.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 80, refFobUsdPerTon: 3650 },
  { hs6: '030323', nameEn: 'Frozen whole Tilapia', nameVi: 'Cá rô phi nguyên con đông lạnh (Nuôi trồng)', cohort: 'tilapia', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 80, refFobUsdPerTon: 2550 },
  { hs6: '030431', nameEn: 'Fresh/chilled Tilapia fillets', nameVi: 'Phi-lê cá rô phi tươi (Nuôi trồng)', cohort: 'tilapia', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 9.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, refFobUsdPerTon: 4600 },
  { hs6: '030451', nameEn: 'Other fresh Tilapia meat', nameVi: 'Thịt cá rô phi tươi khác (Nuôi trồng)', cohort: 'tilapia', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, refFobUsdPerTon: 4100 },
  { hs6: '030271', nameEn: 'Fresh/chilled whole Tilapia', nameVi: 'Cá rô phi nguyên con tươi (Nuôi trồng)', cohort: 'tilapia', isWild: false, sourceTag: 'verified_ver4', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'chilled_fresh', maxSafeTotalDays: 7, refFobUsdPerTon: 3100 },

  // EXTENDED CHAPTER 03 & 16
  { hs6: '030354', nameEn: 'Frozen marine mackerel', nameVi: 'Cá thu biển đông lạnh (Mở rộng Ch.03)', cohort: 'other_wild', isWild: true, sourceTag: 'extended_ch03_16', mfnTariffPct: 20.0, evfta2026Pct: 2.8, aveIuuPct: 20.87, tempClass: 'frozen', maxSafeTotalDays: 60, histamineRisk: true, refFobUsdPerTon: 3400 },
  { hs6: '030484', nameEn: 'Frozen swordfish fillets', nameVi: 'Phi-lê cá kiếm đông lạnh (Mở rộng Ch.03)', cohort: 'other_wild', isWild: true, sourceTag: 'extended_ch03_16', mfnTariffPct: 15.0, evfta2026Pct: 0.0, aveIuuPct: 20.87, tempClass: 'frozen', maxSafeTotalDays: 60, refFobUsdPerTon: 8900 },
  { hs6: '030489', nameEn: 'Other frozen marine fish fillets (snapper, mahi-mahi)', nameVi: 'Phi-lê cá biển khác đông lạnh (cá hồng, cá nục heo)', cohort: 'other_wild', isWild: true, sourceTag: 'extended_ch03_16', mfnTariffPct: 15.0, evfta2026Pct: 0.0, aveIuuPct: 20.87, tempClass: 'frozen', maxSafeTotalDays: 65, refFobUsdPerTon: 5800 },
  { hs6: '030499', nameEn: 'Frozen surimi & minced marine fish', nameVi: 'Surimi / chả cá biển đông lạnh (Mở rộng Ch.03)', cohort: 'other_wild', isWild: true, sourceTag: 'extended_ch03_16', mfnTariffPct: 14.2, evfta2026Pct: 2.0, aveIuuPct: 20.87, tempClass: 'frozen', maxSafeTotalDays: 75, refFobUsdPerTon: 3100 },
  { hs6: '030779', nameEn: 'Frozen clams, cockles & ark shells (Bivalves)', nameVi: 'Nghêu / sò đông lạnh (Nhuyễn thể 2 mảnh vỏ — Rủi ro SPS cao)', cohort: 'bivalve', isWild: false, sourceTag: 'extended_ch03_16', mfnTariffPct: 8.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 65, spsBivalveRisk: true, refFobUsdPerTon: 2950 },
  { hs6: '160556', nameEn: 'Prepared/preserved clams, cockles & ark shells', nameVi: 'Nghêu / sò chế biến hấp chín (Rủi ro SPS đặc thù EU)', cohort: 'bivalve', isWild: false, sourceTag: 'extended_ch03_16', mfnTariffPct: 20.0, evfta2026Pct: 0.0, aveIuuPct: 0.0, tempClass: 'frozen', maxSafeTotalDays: 75, spsBivalveRisk: true, refFobUsdPerTon: 3600 },
  { hs6: '160420', nameEn: 'Other prepared/preserved fish (fish cakes, breaded)', nameVi: 'Chả cá / cá tẩm bột chế biến khác (Mở rộng Ch.16)', cohort: 'other_wild', isWild: true, sourceTag: 'extended_ch03_16', mfnTariffPct: 20.0, evfta2026Pct: 2.8, aveIuuPct: 20.87, tempClass: 'frozen', maxSafeTotalDays: 80, refFobUsdPerTon: 4700 },
];

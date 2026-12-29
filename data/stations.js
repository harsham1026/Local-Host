const STATIONS = [
  // Doddapete Circle (CITY-SMG-01)
  {
    stationCode: 'SMG-VNB-01',
    name: 'Vinoba Nagara PS',
    circleId: 'CITY-SMG-01',
    circleName: 'Doddapete Circle',
    inChargeRank: 'PI',
    phone: '08182-261424 / 9480803373',
    email: 'vinobanagarashi@ksp.gov.in',
    address: 'Police Chowki, Vinobanagara, Shivamogga Town',
  },
  {
    stationCode: 'SMG-DDP-02',
    name: 'Doddapete PS',
    circleId: 'CITY-SMG-01',
    circleName: 'Doddapete Circle',
    inChargeRank: 'PI',
    phone: '08182-261414 / 9480803330',
    email: 'doddapeteshi@ksp.gov.in',
    address: 'Sagara Road, Shivamogga City',
  },
  {
    stationCode: 'SMG-WTR-03',
    name: 'West Traffic PS',
    circleId: 'CITY-SMG-01',
    circleName: 'Doddapete Circle',
    inChargeRank: 'PSI',
    phone: '08183-261417 / 9480803346',
    email: 'shimogawesttrafficshi@ksp.gov.in',
    address: 'Sagara Road, Shivamogga City',
  },

  // Kote Circle (CITY-SMG-02)
  {
    stationCode: 'SMG-KTE-01',
    name: 'Kote PS',
    circleId: 'CITY-SMG-02',
    circleName: 'Kote Circle',
    inChargeRank: 'PI',
    phone: '08182-261415 / 9480803347',
    email: 'koteshi@ksp.gov.in',
    address: 'Old Post Office Road, Shivamogga City',
  },
  {
    stationCode: 'SMG-JYN-02',
    name: 'Jayanagara PS',
    circleId: 'CITY-SMG-02',
    circleName: 'Kote Circle',
    inChargeRank: 'PI',
    phone: '08182-261416 / 9480803348',
    email: 'jayanagarashi@ksp.gov.in',
    address: 'Beside RTO Office, Shivamogga City',
  },
  {
    stationCode: 'SMG-CEN-03',
    name: 'CEN PS',
    circleId: 'CITY-SMG-02',
    circleName: 'Kote Circle',
    inChargeRank: 'PI',
    phone: '08182-261426 / 9480803383',
    email: 'cenpsshi@ksp.gov.in',
    address: 'Beside RTO Office Road, Shivamogga City',
  },
  {
    stationCode: 'SMG-ETR-04',
    name: 'East Traffic PS',
    circleId: 'CITY-SMG-02',
    circleName: 'Kote Circle',
    inChargeRank: 'PSI',
    phone: '08182-240666 / 9480803335',
    email: 'trafficeasstshi@ksp.gov.in',
    address: 'Old Post Office Road, Kote Road, Shivamogga',
  },
  {
    stationCode: 'SMG-WMN-05',
    name: 'Women PS',
    circleId: 'CITY-SMG-02',
    circleName: 'Kote Circle',
    inChargeRank: 'PI',
    phone: '08182-227310 / 9480803349',
    email: 'shimogawomenshi@ksp.gov.in',
    address: 'Sagara Road, Shivamogga City',
  },

  // Shivamogga Rural Circle (CIR-SMG-RUR)
  {
    stationCode: 'SMG-TNG-01',
    name: 'Tunganagar PS',
    circleId: 'CIR-SMG-RUR',
    circleName: 'Shivamogga Rural Circle',
    inChargeRank: 'PI',
    phone: '08182-261423 / 9480803370',
    email: 'tunganagarashi@ksp.gov.in',
    address: 'Tunganagara, Shivamogga City',
  },
  {
    stationCode: 'SMG-RUR-02',
    name: 'Shivamogga Rural PS',
    circleId: 'CIR-SMG-RUR',
    circleName: 'Shivamogga Rural Circle',
    inChargeRank: 'PI',
    phone: '08182-261418 / 9480803350',
    email: 'shivamoggaruralshi@ksp.gov.in',
    address: 'Sagara Road, Shivamogga City',
  },
  {
    stationCode: 'SMG-KMS-03',
    name: 'Kumsi PS',
    circleId: 'CIR-SMG-RUR',
    circleName: 'Shivamogga Rural Circle',
    inChargeRank: 'PSI',
    phone: '08182-262332 / 9480803351',
    email: 'kumsishi@ksp.gov.in',
    address: 'Hosanagara Road, Ripponpete',
  },

  // Bhadravathi Town Circle (CITY-BDV-01)
  {
    stationCode: 'BDV-OTN-01',
    name: 'Old Town PS',
    circleId: 'CITY-BDV-01',
    circleName: 'Bhadravathi Town Circle',
    inChargeRank: 'PSI',
    phone: '08282-274343 / 9480803354',
    email: 'oldtownbdvtshi@ksp.gov.in',
    address: 'NST Road, Old Town, Bhadravathi',
  },
  {
    stationCode: 'BDV-NTN-02',
    name: 'New Town PS',
    circleId: 'CITY-BDV-01',
    circleName: 'Bhadravathi Town Circle',
    inChargeRank: 'PSI',
    phone: '08282-274313 / 9480803355',
    email: 'newtownbdvtshi@ksp.gov.in',
    address: 'Umblebylu Road, New Town, Bhadravathi',
  },
  {
    stationCode: 'BDV-HSM-03',
    name: 'Hosamane PS',
    circleId: 'CITY-BDV-01',
    circleName: 'Bhadravathi Town Circle',
    inChargeRank: 'PSI',
    phone: '08282-266033 / 9480803312',
    email: 'hosamaneshi@ksp.gov.in',
    address: 'Beside Taluk Office, Bhadravathi Town',
  },
  {
    stationCode: 'BDV-TRF-04',
    name: 'Bhadravathi Traffic PS',
    circleId: 'CITY-BDV-01',
    circleName: 'Bhadravathi Town Circle',
    inChargeRank: 'PSI',
    phone: '08282-276314 / 9480803356',
    email: 'bdvttrafficshi@ksp.gov.in',
    address: 'Bhadravathi Town',
  },

  // Bhadravathi Rural Circle (CIR-BDV-RUR)
  {
    stationCode: 'BDV-PPT-05',
    name: 'Paper Town PS',
    circleId: 'CIR-BDV-RUR',
    circleName: 'Bhadravathi Rural Circle',
    inChargeRank: 'PI',
    phone: '08282-270456 / 9480803358',
    email: 'papertownbdvtshi@ksp.gov.in',
    address: 'Paper Town, Bhadravathi',
  },
  {
    stationCode: 'BDV-RUR-06',
    name: 'Bhadravathi Rural PS',
    circleId: 'CIR-BDV-RUR',
    circleName: 'Bhadravathi Rural Circle',
    inChargeRank: 'PI',
    phone: '08183-266033 / 9480803335',
    email: 'bdvtruralshi@ksp.gov.in',
    address: 'Miltri Camp, Bypass Road, Bhadravathi',
  },
  {
    stationCode: 'BDV-HLH-07',
    name: 'Holehonnuru PS',
    circleId: 'CIR-BDV-RUR',
    circleName: 'Bhadravathi Rural Circle',
    inChargeRank: 'PI',
    phone: '08282-235494 / 9480803359',
    email: 'holehonnurshi@ksp.gov.in',
    address: 'Beside Govt. Hospital, Holehonnuru',
  },

  // Sagara Circle (CIR-SGR-01)
  {
    stationCode: 'SGR-TWN-01',
    name: 'Sagara Town PS',
    circleId: 'CIR-SGR-01',
    circleName: 'Sagara Circle',
    inChargeRank: 'PI',
    phone: '08183-226067 / 9480803360',
    email: 'sagartownshi@ksp.gov.in',
    address: 'Beside Bus Stand, Sagara Town',
  },
  {
    stationCode: 'SGR-RUR-02',
    name: 'Sagara Rural PS',
    circleId: 'CIR-SGR-01',
    circleName: 'Sagara Circle',
    inChargeRank: 'PI',
    phone: '08183-226194 / 9480803361',
    email: 'sagarruralshi@ksp.gov.in',
    address: 'Near Ganapathi Kere, Sagara Town',
  },
  {
    stationCode: 'SGR-KRG-03',
    name: 'Kargal PS',
    circleId: 'CIR-SGR-01',
    circleName: 'Sagara Circle',
    inChargeRank: 'PSI',
    phone: '08186-240324 / 9480803362',
    email: 'kargalshi@ksp.gov.in',
    address: 'Kargal Town, Sagara Taluk',
  },
  {
    stationCode: 'SGR-ANP-04',
    name: 'Anandapura PS',
    circleId: 'CIR-SGR-01',
    circleName: 'Sagara Circle',
    inChargeRank: 'PSI',
    phone: '08186-244733 / 9480803363',
    email: 'anandapurashi@ksp.gov.in',
    address: 'Sagara Road, Anandapura',
  },

  // Shikaripura Circle (CIR-SKP-01)
  {
    stationCode: 'SKP-RUR-01',
    name: 'Shikaripura Rural PS',
    circleId: 'CIR-SKP-01',
    circleName: 'Shikaripura Circle',
    inChargeRank: 'PI',
    phone: '08187-222430 / 9480803366',
    email: 'shikaripuraruralshi@ksp.gov.in',
    address: 'Shiralakoppa Road, Shikaripura',
  },
  {
    stationCode: 'SKP-SRL-02',
    name: 'Shiralakoppa PS',
    circleId: 'CIR-SKP-01',
    circleName: 'Shikaripura Circle',
    inChargeRank: 'PSI',
    phone: '08187-234511 / 9480803367',
    email: 'shiralakoppashi@ksp.gov.in',
    address: 'Hirekeruru Road, Shiralakoppa Town',
  },
  {
    stationCode: 'SKP-TWN-03',
    name: 'Shikaripura Town PS',
    circleId: 'CIR-SKP-01',
    circleName: 'Shikaripura Circle',
    inChargeRank: 'PSI',
    phone: '08187-222772 / 9480803371',
    email: 'shikaripurashi@ksp.gov.in',
    address: 'Beside RMC, Shikaripura',
  },

  // Soraba Circle (CIR-SRB-01)
  {
    stationCode: 'SKP-SRB-04',
    name: 'Soraba PS',
    circleId: 'CIR-SRB-01',
    circleName: 'Soraba Circle',
    inChargeRank: 'PSI',
    phone: '08184-272210 / 9480803368',
    email: 'sorabashi@ksp.gov.in',
    address: 'Beside Taluk Office, Soraba',
  },
  {
    stationCode: 'SKP-ANV-05',
    name: 'Anavatti PS',
    circleId: 'CIR-SRB-01',
    circleName: 'Soraba Circle',
    inChargeRank: 'PSI',
    phone: '08184-267135 / 9480803369',
    email: 'anavattishi@ksp.gov.in',
    address: 'Soraba Road, Anavatti',
  },

  // Thirthahalli Circle (CIR-TTH-01)
  {
    stationCode: 'TTH-TWN-01',
    name: 'Thirthahalli PS',
    circleId: 'CIR-TTH-01',
    circleName: 'Thirthahalli Circle',
    inChargeRank: 'PI',
    phone: '08181-228310 / 9480803333',
    email: 'thirthahallishi@ksp.gov.in',
    address: 'Thirthahalli Town',
  },
  {
    stationCode: 'TTH-MLR-02',
    name: 'Malur PS',
    circleId: 'CIR-TTH-01',
    circleName: 'Thirthahalli Circle',
    inChargeRank: 'PSI',
    phone: '08181-235142 / 9480803353',
    email: 'malurshi@ksp.gov.in',
    address: 'Thirthahalli Road, Malur',
  },
  {
    stationCode: 'TTH-AGM-03',
    name: 'Agumbe PS',
    circleId: 'CIR-TTH-01',
    circleName: 'Thirthahalli Circle',
    inChargeRank: 'PSI',
    phone: '08181-233181 / 9480803314',
    email: 'agumbeshi@ksp.gov.in',
    address: 'Near Bus Stand, Agumbe',
  },

  // Hosanagara Circle (CIR-HSN-01)
  {
    stationCode: 'TTH-HSN-04',
    name: 'Hosanagara PS',
    circleId: 'CIR-HSN-01',
    circleName: 'Hosanagara Circle',
    inChargeRank: 'PSI',
    phone: '08185-221244 / 9480803364',
    email: 'hosanagarshi@ksp.gov.in',
    address: 'Near Bus Stand, Hosanagara',
  },
  {
    stationCode: 'TTH-RPN-05',
    name: 'Ripponpete PS',
    circleId: 'CIR-HSN-01',
    circleName: 'Hosanagara Circle',
    inChargeRank: 'PSI',
    phone: '08185-242635 / 9480803365',
    email: 'ripponpeteshi@ksp.gov.in',
    address: 'Hosanagara Road, Beside Ganapathi Temple, Ripponpete',
  },
  {
    stationCode: 'TTH-NGR-06',
    name: 'Nagara PS',
    circleId: 'CIR-HSN-01',
    circleName: 'Hosanagara Circle',
    inChargeRank: 'PSI',
    phone: '08183-243433 / 9480803313',
    email: 'nagarashi@ksp.gov.in',
    address: 'Nagara',
  },
];

const CIRCLE_GEO = {
  'CITY-SMG-01': { lat: 13.9299, lng: 75.5681, radiusMeters: 5000 },
  'CITY-SMG-02': { lat: 13.9280, lng: 75.5715, radiusMeters: 5000 },
  'CIR-SMG-RUR': { lat: 13.9450, lng: 75.5450, radiusMeters: 8000 },
  'CITY-BDV-01': { lat: 13.8485, lng: 75.7050, radiusMeters: 6000 },
  'CIR-BDV-RUR': { lat: 13.8550, lng: 75.7200, radiusMeters: 8000 },
  'CIR-SGR-01': { lat: 14.1670, lng: 75.0341, radiusMeters: 8000 },
  'CIR-SKP-01': { lat: 14.2712, lng: 75.3578, radiusMeters: 8000 },
  'CIR-SRB-01': { lat: 14.3792, lng: 75.0913, radiusMeters: 8000 },
  'CIR-TTH-01': { lat: 13.6884, lng: 75.2455, radiusMeters: 8000 },
  'CIR-HSN-01': { lat: 13.9167, lng: 75.0667, radiusMeters: 8000 },
};

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function getStationGeo(stationCode) {
  const station = STATIONS.find((s) => s.stationCode === stationCode) || STATIONS[0];
  const geo = CIRCLE_GEO[station.circleId] || CIRCLE_GEO['CITY-SMG-01'];
  return {
    stationCode: station.stationCode,
    stationName: station.name,
    circleId: station.circleId,
    centerLat: geo.lat,
    centerLng: geo.lng,
    radiusMeters: geo.radiusMeters,
  };
}

function checkWithinStationLimit(stationCode, lat, lng) {
  const geo = getStationGeo(stationCode);
  const distanceMeters = haversineMeters(geo.centerLat, geo.centerLng, Number(lat), Number(lng));
  return {
    withinLimit: distanceMeters <= geo.radiusMeters,
    distanceMeters,
    radiusMeters: geo.radiusMeters,
    stationName: geo.stationName,
    stationCode: geo.stationCode,
    centerLat: geo.centerLat,
    centerLng: geo.centerLng,
  };
}

module.exports = { STATIONS, haversineMeters, getStationGeo, checkWithinStationLimit };

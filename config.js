// Settings for the development platform. Everything here is public by design (publishable keys, no secrets).
// The planner "chatthills" must exist on that platform.
window.CHATTHILLS_CONFIG = {
    apiUrl: 'https://api.development.simplified.travel',
    planner: 'chatthills',
    supabaseUrl: 'https://bugzuqvuqlwyyqrvrjif.supabase.co',
    supabaseKey: 'sb_publishable_CmN8NirMUpePYR2wXmZO1A_TQtxwhKw',
    realtimeUrl: 'wss://realtime.simplified.travel:6001/app/eaPPxag89nwvCJ6oa4yepwxF?protocol=7&client=st-sdk',
    // Optional. A Google Maps JavaScript API browser key (restricted to this page's address in Google Cloud) and a Map ID turn each
    // day's map interactive. Without a key the widget's static map image is shown.
    googleMapsKey: 'AIzaSyBuBEVcQZK8VeZQqA1RD9TjegzB2RpO7gw',
    googleMapId: '3e0a2dbababfaec8e49287ff',
};

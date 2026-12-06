/*
 * Interactive day maps (Google Maps JavaScript API) for the Chatt Hills planner. Shared by the standalone demo and the WordPress page.
 *
 * templates.js leaves <div data-ct-map="DATE" data-points="[...]"> for each day when a Google key is set (otherwise it uses the widget's
 * static map image). This file fills those placeholders. The widget redraws its DOM as a plan streams in, which would empty a map
 * placed inside it, so each day's map lives in an element we keep and put back into whichever placeholder is current.
 *
 * Settings are read from the widget's root element (the element with class st-root), where both pages put them:
 *   data-google-maps-key (or data-google-key)  a Google Maps JavaScript API browser key, restricted to the site's addresses
 *   data-google-map-id                         a Map ID (Google Cloud > Map Management); Google's DEMO_MAP_ID works while developing
 * On the standalone page site.js sets them from config.js; on WordPress the plugin prints them from its settings.
 */
(function () {
    'use strict';

    var googleReady;
    var dayMaps = {};

    function rootElement() {
        return document.querySelector('.st-root') || document.querySelector('[data-st-plan]') || document.getElementById('plan');
    }

    // { key, id }: key is empty when the page has no Google key, and then the widget's static map is shown instead
    function settings() {
        var root = rootElement();
        if (!root) return { key: '', id: '' };
        return {
            key: root.getAttribute('data-google-maps-key') || root.getAttribute('data-google-key') || '',
            id: root.getAttribute('data-google-map-id') || '',
        };
    }

    function loadGoogle(key) {
        if (!googleReady) {
            googleReady = new Promise(function (resolve, reject) {
                window.__chattHillsMapsReady = resolve;
                var script = document.createElement('script');
                script.async = true;
                script.onerror = reject;
                script.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) +
                    '&v=weekly&loading=async&language=en&region=US&callback=__chattHillsMapsReady';
                document.head.appendChild(script);
            });
        }
        return googleReady;
    }

    async function drawMap(element, points, config) {
        await loadGoogle(config.key);
        var maps = await google.maps.importLibrary('maps');
        var marker = await google.maps.importLibrary('marker');
        var map = new maps.Map(element, {
            center: { lat: points[0].lat, lng: points[0].lng },
            zoom: 12,
            mapId: config.id || 'DEMO_MAP_ID', // advanced markers need a map id
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
        });
        var bounds = new google.maps.LatLngBounds();
        var markers = [];
        points.forEach(function (point) {
            bounds.extend({ lat: point.lat, lng: point.lng });
            markers.push(new marker.AdvancedMarkerElement({
                map: map,
                position: { lat: point.lat, lng: point.lng },
                title: point.title,
                content: new marker.PinElement({ glyphText: point.label, glyphColor: 'white', background: '#036067', borderColor: '#02484d' }).element,
            }));
        });
        map.fitBounds(bounds, 48);
        google.maps.event.addListenerOnce(map, 'idle', function () { if (map.getZoom() > 16) map.setZoom(16); });
        return { map: map, markers: markers, bounds: bounds };
    }

    // Putting a Google map's element back into the page (after the widget redrew around it) drops its advanced markers, so add them again
    function reattach(saved) {
        if (!saved.drawn) return;
        google.maps.event.trigger(saved.drawn.map, 'resize');
        saved.drawn.markers.forEach(function (m) { m.map = null; m.map = saved.drawn.map; });
        saved.drawn.map.fitBounds(saved.drawn.bounds, 48);
    }

    function hydrate() {
        var config = settings();
        if (!config.key) return;
        document.querySelectorAll('[data-ct-map]').forEach(function (placeholder) {
            var day = placeholder.getAttribute('data-ct-map');
            var signature = placeholder.getAttribute('data-points');
            var saved = dayMaps[day];
            if (saved && saved.signature === signature) {
                if (saved.element.parentNode !== placeholder) {
                    placeholder.appendChild(saved.element);
                    setTimeout(function () { reattach(saved); }, 0);
                }
                return;
            }
            var points;
            try { points = JSON.parse(signature); } catch (e) { return; }
            if (saved && saved.element.parentNode) saved.element.parentNode.removeChild(saved.element);
            var element = document.createElement('div');
            element.className = 'ct-gmap-canvas';
            placeholder.appendChild(element);
            dayMaps[day] = { element: element, signature: signature };
            var entry = dayMaps[day];
            drawMap(element, points, config).then(function (drawn) { entry.drawn = drawn; }).catch(function (error) {
                console.warn('Day map could not be drawn (check the Google key and Map ID):', error);
                element.textContent = 'The map could not be loaded.';
            });
        });
    }

    // Watch the page for new placeholders (the widget draws them as the plan streams in)
    var queued = false;
    new MutationObserver(function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; hydrate(); });
    }).observe(document.documentElement, { childList: true, subtree: true });

    window.ChattHillsMaps = { settings: settings };
})();

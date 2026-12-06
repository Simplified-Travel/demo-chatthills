/*
 * Chatt Hills trip planner demo: mounts the Simplified Travel widget in #plan and runs the page's own dialogs.
 * The widget (kiosk mode, planner "chatthills") owns everything under #plan; src/templates.js is its markup.
 */
(function () {
    'use strict';
    var $ = function (id) { return document.getElementById(id); };

    function modal(title, content) {
        $('modal-title').textContent = title;
        $('modal-content').innerHTML = content; // our own static text below, never plan data
        $('modal').showModal();
    }
    $('about').onclick = function () {
        modal('One possible visitor experience.',
            '<p>This independent design concept explores a Chatt Hills trip planning interface for review by the destination team and Paradise. Colours, layout, wording and workflow can all be adapted.</p>' +
            '<p>The plans on this page are written live by the Simplified Travel plan generator for Chattahoochee Hills. Tell it when you are coming and who is travelling, and it builds a day-by-day plan with maps and photos. You can ask for a different stop with <strong>Try another</strong>.</p>' +
            '<p>Some controls from the design (View details, Remove, Save on this device, Download, trip notes) are drawn but do not work yet. <strong>No booking, supplier availability, live pricing or route calculation is connected.</strong> Plans are AI-written: confirm hours, access and reservations with each place before you go.</p>' +
            '<p class="muted">English interface. External destination-guide links need an internet connection.</p>');
    };
    $('credits').onclick = function () {
        modal('Concept & image credits',
            '<p>Interface concept: Simplified.Travel, 30 October 2026. Prepared for Chattahoochee Hills / Paradise.</p>' +
            '<p>Palette, destination logo, three photographs and inspiration themes were drawn from <a href="https://tourchatthills.com/plan-your-visit/get-inspired/" target="_blank" rel="noopener">tourchatthills.com</a>. The logo and photographs were supplied with the client’s design direction; rights remain with their respective owners.</p>' +
            '<p>This is not an approved final design. Production use will use the destination team’s approved assets and provider information. System fonts replace the website’s proprietary font.</p>');
    };
    $('close-modal').onclick = function () { $('modal').close(); };
    $('modal').addEventListener('click', function (e) {
        if (e.target !== $('modal')) return;
        var r = $('modal').getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $('modal').close();
    });

    var config = window.CHATTHILLS_CONFIG;
    if (!config || !window.SimplifiedTravel) {
        $('plan').innerHTML = '<p class="muted">The planner could not start.</p>';
        return;
    }
    // js/maps.js reads the Google settings from the widget's root element
    $('plan').setAttribute('data-google-maps-key', config.googleMapsKey || '');
    $('plan').setAttribute('data-google-map-id', config.googleMapId || '');
    SimplifiedTravel.mount($('plan'), {
        mode: 'kiosk',
        flow: 'survey',
        apiUrl: config.apiUrl,
        planner: config.planner,
        supabaseUrl: config.supabaseUrl,
        supabaseKey: config.supabaseKey,
        realtimeUrl: config.realtimeUrl,
        locale: 'en',
    }).then(function (widget) {
        // Keep the visitor looking at the planner once they start
        widget.on('plan.created', function () { $('plan').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
})();

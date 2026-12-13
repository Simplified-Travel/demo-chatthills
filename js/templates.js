/*
 * Chatt Hills trip planner: templates for the Simplified Travel widget (kiosk mode). Styled by skin.css.
 *
 * Shared by the standalone demo page and the WordPress page. Must run after plan-widget.js (and js/maps.js) and before the widget mounts.
 *
 * Layout: a panel on the left (the questions, then the visitor's answers) and "your possibilities" on the right (an empty
 * state, then the progress, then the plan). The widget draws the survey, the progress and the plan one after another into one
 * root, so each template draws the same two-column grid and the page looks like one planner. While a plan streams in, the
 * progress row stays above it; the plan's row has an empty left cell until the run is done, then takes the panel.
 *
 * Questions are the ones the Visit Thunder Bay demo asks (dates, travellers, budget, ways to get around). The destination is
 * locked in the planner.
 *
 * The design has controls the platform cannot do yet (View details, Remove, Save on this device, Download, trip notes,
 * Restore stops). They are drawn, marked aria-disabled and answer with a short note. See SOON below.
 */
(function () {
    'use strict';
    var html = SimplifiedTravel.html;
    var safeUrl = SimplifiedTravel.safeUrl;

    var BUDGETS = ['1', '2', '3', '4', '5'];
    // The platform's spelling of the modes (see the skinning guide)
    var TRANSPORT = ['Car', 'Walking', 'Bicycle', 'Public Transit', 'Taxi', 'Uber'];
    var SOON = 'Not available in this demo yet.';
    var remembered = null; // the answers from the last form sent (see the submit listener at the end)

    function today() {
        var d = new Date();
        var p = function (n) { return String(n).padStart(2, '0'); };
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    }
    function dateRange(ctx, arrive, depart) {
        return depart && depart !== arrive ? ctx.formatDate(arrive) + ' to ' + ctx.formatDate(depart) : ctx.formatDate(arrive);
    }
    function plural(n, one, many) {
        return n + ' ' + (n === 1 ? one : many);
    }
    function pad(n) {
        return String(n).padStart(2, '0');
    }

    // A control the platform cannot do yet: drawn as designed, but marked, and it answers with a note (see the click handler below)
    function soon(label, extra) {
        return html`<button type="button" class="${extra || ''}" aria-disabled="true" data-ct-soon title="${SOON}">${label}</button>`;
    }

    /* ---------- The day's map ---------- */

    // With a Google key the day gets an interactive map (js/maps.js fills the placeholder); without one, the widget's static map image.
    // The widget draws no map while a plan is still streaming in.
    function dayMap(day, ctx) {
        if (!ctx.media || !ctx.media.mapUrl || (ctx.planner && ctx.planner.features && ctx.planner.features.showMaps === false)) return '';
        var key = window.ChattHillsMaps ? window.ChattHillsMaps.settings().key : '';
        if (!key) return ctx.part('map', day);
        var points = day.activities.reduce(function (list, a) {
            var at = a.location && a.location.location;
            if (at && typeof at.latitude === 'number' && typeof at.longitude === 'number') {
                list.push({ lat: at.latitude, lng: at.longitude, label: String(a.id), title: a.activity || a.title || '' });
            }
            return list;
        }, []);
        if (!points.length) return '';
        return html`<div class="ct-gmap" role="region" aria-label="${ctx.t('map of day')} ${day.number}" data-ct-map="${day.date}" data-points="${JSON.stringify(points)}"></div>`;
    }

    /* ---------- Pieces ---------- */

    // The panel's answers, once the visitor has made a plan (or while it is being made)
    function answers(view, ctx, request) {
        var chips = [];
        var values = view.values && view.values.arrive ? view.values : remembered || view.values || {};
        var dates = request && request.attributes && request.attributes.travel_dates;
        var arrive = values.arrive || (dates && dates.arrive);
        var depart = values.depart || (dates && dates.depart);
        if (arrive) chips.push(dateRange(ctx, arrive, depart));
        if (values.adults) {
            var people = Number(values.adults) + Number(values.children || 0) + Number(values.infants || 0);
            chips.push(plural(people, 'traveller', 'travellers'));
            if (Number(values.pets)) chips.push(plural(Number(values.pets), 'pet', 'pets'));
        }
        var level = String(values.budget || (request && request.attributes && request.attributes.budget && request.attributes.budget.level) || '');
        if (level) chips.push(ctx.t('budget ' + level));
        return chips;
    }

    function panelSummary(view, ctx, request, restart) {
        var chips = answers(view, ctx, request);
        return html`
            <div class="ct-panel">
                <span class="ct-eyebrow">01 / Your escape</span>
                <h3>Your trip, your way.</h3>
                <p class="ct-muted">${chips.length ? 'These are the answers behind this plan. Want something different? Plan a different trip.' : 'Want something different? Plan a different trip.'}</p>
                ${chips.length ? html`<ul class="ct-chips">${chips.map(function (c) { return html`<li class="ct-chip">${c}</li>`; })}</ul>` : ''}
                ${restart ? html`<button class="ct-btn" type="button" data-st="restart">${ctx.t('start again')} <span aria-hidden="true">↗</span></button>` : ''}
            </div>
        `;
    }

    function regenerateMarkup(a, ctx, name) {
        var regen = ctx.regeneration;
        if (!regen || !regen.regenerable) return { button: '', form: '' };
        var where = html`data-st-target-date="${a.date}" data-st-target-id="${a.id}"`;
        var open = regen.asking && regen.asking.date === a.date && String(regen.asking.id || '') === String(a.id);
        if (open) {
            return {
                button: '',
                form: html`
                    <form class="ct-regen" data-st-regenerate="ask" ${where} novalidate>
                        <label for="regen-${a.date}-${a.id}">${ctx.t('regenerate title')}</label>
                        <textarea id="regen-${a.date}-${a.id}" name="feedback" rows="2" placeholder="${ctx.t('regenerate placeholder')}"></textarea>
                        <button class="ct-btn" type="submit">${ctx.t('regenerate go')}</button>
                        <button class="ct-link" type="button" data-st-regenerate="close">${ctx.t('regenerate cancel')}</button>
                    </form>`,
            };
        }
        return {
            button: html`<button type="button" data-st-regenerate="open" ${where} aria-label="${ctx.t('regenerate')}: ${name}">${ctx.t('regenerate')}</button>`,
            form: '',
        };
    }

    // Right-hand empty state, from the design
    var empty = html`
        <div class="ct-empty">
            <div class="ct-empty-inner">
                <div class="ct-empty-icon" aria-hidden="true">❋</div>
                <span class="ct-eyebrow">02 / Your possibilities</span>
                <h3>Your escape starts<br>with a little curiosity.</h3>
                <p>Tell us when you are coming and who is travelling, then select “Create my trip” to see a possible journey through the Hills.</p>
            </div>
        </div>
    `;

    /* ---------- The configuration ---------- */

    SimplifiedTravel.configure({
        // This site says "plan"; the generator's own text says "itinerary"
        transformText: function (text) {
            return text.replace(/itineraries/gi, 'plans').replace(/itinerary/gi, 'plan');
        },
        messages: {
            'start again': 'Plan a different trip',
            'try again': 'Try again',
            regenerate: 'Try another',
            'regenerate title': 'Try another for this stop',
            'create plan': 'Create my trip',
            creating: 'Starting…',
            'generating': 'Opening your journey…',
            'plan not found': 'This plan could not be loaded.',
            'generation failed': 'Something went wrong building your plan. Please try again.',
            'link copied': 'Link copied',
        },
        templates: {
            survey: function (view, ctx) {
                var invalid = view.errors.dates ? 'true' : 'false';
                return html`
                    <div class="ct-grid">
                        <form class="ct-panel" data-st="survey" novalidate>
                            <span class="ct-eyebrow">01 / Your escape</span>
                            <h3>Let’s make it yours.</h3>
                            <p class="ct-muted">A few details about your trip. Plenty of room to make changes.</p>
                            <div class="ct-two">
                                <label class="ct-field" for="ct-arrive">Arrive
                                    <input id="ct-arrive" name="arrive" type="date" min="${today()}" value="${view.values.arrive}" aria-invalid="${invalid}" aria-describedby="ct-dates-error">
                                </label>
                                <label class="ct-field" for="ct-depart">Depart
                                    <input id="ct-depart" name="depart" type="date" min="${today()}" value="${view.values.depart}" aria-invalid="${invalid}" aria-describedby="ct-dates-error">
                                </label>
                            </div>
                            <p id="ct-dates-error" class="ct-error" role="alert">${view.errors.dates ? ctx.t(view.errors.dates) : ''}</p>
                            <fieldset class="ct-set">
                                <legend>Number of travellers</legend>
                                <div class="ct-two">
                                    ${[['adults', 'Adults', 1], ['children', 'Children', 0], ['infants', 'Infants', 0], ['pets', 'Pets', 0]].map(function (c) {
                                        return html`<label class="ct-field" for="ct-${c[0]}">${c[1]}
                                            <input id="ct-${c[0]}" name="${c[0]}" type="number" min="${c[2]}" max="20" inputmode="numeric" value="${view.values[c[0]]}" aria-invalid="${c[0] === 'adults' && view.errors.adults ? 'true' : 'false'}" aria-describedby="ct-people-error">
                                        </label>`;
                                    })}
                                </div>
                            </fieldset>
                            <label class="ct-field" for="ct-budget">Budget
                                <div class="ct-sel">
                                    <select id="ct-budget" name="budget" aria-invalid="${view.errors.budget ? 'true' : 'false'}" aria-describedby="ct-people-error">
                                        ${BUDGETS.map(function (level) {
                                            return html`<option value="${level}" ${String(view.values.budget) === level ? 'selected' : ''}>${ctx.t('budget ' + level)}</option>`;
                                        })}
                                    </select>
                                </div>
                            </label>
                            <p id="ct-people-error" class="ct-error" role="alert">${view.errors.adults ? ctx.t(view.errors.adults) : view.errors.budget ? ctx.t(view.errors.budget) : ''}</p>
                            <fieldset class="ct-set">
                                <legend>Preferred ways to get around</legend>
                                <div class="ct-choices">
                                    ${TRANSPORT.map(function (mode) {
                                        var chosen = (view.values.transport || []).indexOf(mode) !== -1;
                                        return html`<label class="ct-choice"><input type="checkbox" name="transport" value="${mode}" ${chosen ? 'checked' : ''}><span>${mode}</span></label>`;
                                    })}
                                </div>
                            </fieldset>
                            <button class="ct-btn" type="submit" ${view.submitting ? 'disabled' : ''}>${ctx.t(view.submitting ? 'creating' : 'create plan')} <span aria-hidden="true">↗</span></button>
                            <p class="ct-note">Plans are written by AI from local knowledge. Confirm hours, access and bookings with each place before you go.</p>
                        </form>
                        <div class="ct-main">${empty}</div>
                    </div>
                `;
            },

            progress: function (view, ctx) {
                var known = typeof view.percent === 'number' && isFinite(view.percent);
                var percent = known ? Math.max(0, Math.min(100, Math.round(view.percent))) : 0;
                var thoughts = view.thoughts && view.thoughts.length ? view.thoughts : view.thought ? [view.thought] : [];
                return html`
                    <div class="ct-grid" data-st="progress">
                        ${panelSummary(view, ctx, null, false)}
                        <div class="ct-main">
                            <div class="ct-progress" role="status">
                                <strong>${ctx.t(view.label || 'generating')}</strong>
                                <p>Building a plan around the Hills. This takes a minute or so.</p>
                                ${thoughts.length ? html`<ul>${thoughts.slice(0, 3).map(function (text) { return html`<li>${text}</li>`; })}</ul>` : ''}
                                <div class="ct-track" role="progressbar" aria-label="Plan progress" aria-valuemin="0" aria-valuemax="100" ${known && !view.indeterminate ? html`aria-valuenow="${percent}"` : ''}>
                                    ${known && !view.indeterminate ? html`<div class="ct-bar" style="width:${percent}%"></div>` : html`<div class="ct-bar ct-moving"></div>`}
                                </div>
                                ${view.note ? html`<p>${view.note}</p>` : ''}
                                ${view.cancelable ? html`<button class="ct-link" type="button" data-st-cancel>${ctx.t('cancel')}</button>` : ''}
                            </div>
                        </div>
                    </div>
                `;
            },

            // Share and Print (when the planner offers them) beside the controls the platform cannot do yet
            actions: function (view, ctx) {
                return html`
                    <span data-st="actions" style="display:contents">
                        ${view.share ? html`<button type="button" class="ct-btn" data-st-action="share">${ctx.t('share')}</button>` : ''}
                        ${view.print ? html`<button type="button" class="ct-btn ct-btn-outline" data-st-action="print">${ctx.t('print')}</button>` : ''}
                        <span class="ct-copied" role="status">${view.note === 'copied' ? ctx.t('link copied') : view.note === 'manual' ? ctx.t('copy link') : ''}</span>
                        ${view.note === 'manual' && view.link ? html`<input class="ct-linkbox" readonly value="${view.link}" aria-label="${ctx.t('link label')}" onfocus="this.select()">` : ''}
                    </span>
                `;
            },

            plan: function (view, ctx) {
                if (view.days.length === 0 && view.lists.length === 0) return '';
                var done = !view.status || view.status !== 'processing';
                var stops = view.days.reduce(function (n, d) { return n + d.activities.length; }, 0);
                var dates = view.request && view.request.attributes && view.request.attributes.travel_dates;
                var chips = [plural(view.days.length, 'day', 'days'), plural(stops, 'stop', 'stops')];
                if (dates && dates.arrive) chips.push(dateRange(ctx, dates.arrive, dates.depart));

                return html`
                    <div class="ct-grid" data-st="plan">
                        ${done ? panelSummary({ values: remembered || {} }, ctx, view.request, true) : html`<div class="ct-spacer"></div>`}
                        <div class="ct-main">
                            <div class="ct-head">
                                <span class="ct-eyebrow">Your Chatt Hills escape · Your plan</span>
                                <h2>A getaway that feels like you.</h2>
                                <ul class="ct-chips">${chips.map(function (c) { return html`<li class="ct-chip">${c}</li>`; })}</ul>
                            </div>
                            <div class="ct-body">
                                ${view.days.map(function (day) { return ctx.render('day', day); })}
                                ${view.lists.map(function (list) { return ctx.render('list', list); })}
                                <p class="ct-travel-note">Leave time to travel between areas. Opening hours, routes and availability are not checked. Confirm details with each place before you go.</p>
                                <label class="ct-field" for="ct-notes">Trip notes
                                    <textarea id="ct-notes" disabled aria-disabled="true" maxlength="500" placeholder="Try a note, such as: Leave time for a long lunch."></textarea>
                                </label>
                                <p class="ct-muted" style="margin:7px 0 0">Trip notes are not available in this demo yet.</p>
                                <div class="ct-tools">
                                    ${soon('Save on this device', 'ct-btn')}
                                    ${soon('Download plan ↓', 'ct-btn ct-btn-outline')}
                                    ${view.actions || (view.status && view.status !== 'processing') ? ctx.render('actions', view.actions || { share: false }) : ''}
                                    ${soon('Restore stops', 'ct-link')}
                                </div>
                                <p class="ct-status" role="status"></p>
                                <p class="ct-disclaimer">${ctx.t('ai disclaimer')}</p>
                            </div>
                        </div>
                    </div>
                `;
            },

            day: function (day, ctx) {
                var count = day.activities.length;
                var stops = day.activities.map(function (activity, i) {
                    return ctx.render('activity', Object.assign({}, activity, { dayNumber: day.number, position: i + 1 }));
                });
                // A stop being made again: its progress and thoughts stand where it was (the widget draws them; the focus goes to this block)
                var pending = ctx.regeneration.pending;
                if (pending && pending.date === day.date) {
                    stops.splice(pending.index, 0, html`<div class="ct-stop ct-pending" data-st="pending" data-st-key="pending-${day.date}" tabindex="-1"><div class="ct-slot">Stop ${pad(pending.index + 1)}</div><div>${SimplifiedTravel.raw(pending.progress)}</div></div>`);
                }
                return html`
                    <section class="ct-day" data-st="day" data-st-key="day-${day.date}" data-st-date="${day.date}">
                        <div class="ct-day-head">
                            <h3>${ctx.t('day')} ${day.number}</h3>
                            <span>${ctx.formatDate(day.date)} · ${plural(count, 'stop', 'stops')}</span>
                        </div>
                        <div class="ct-map">${dayMap(day, ctx)}</div>
                        ${stops}
                    </section>
                `;
            },

            activity: function (a, ctx) {
                var name = a.activity || a.title || '';
                var loc = a.location || {};
                var place = loc.displayName && loc.displayName.text;
                var time = a.start_time ? (a.end_time ? a.start_time + ' – ' + a.end_time : a.start_time) : '';
                var meta = [place && place !== name ? place : '', time].filter(Boolean).join(' · ');
                var links = ctx.planner && ctx.planner.features && ctx.planner.features.showGoogleLinks === false ? [] : [
                    safeUrl(loc.websiteUri) ? html`<a href="${safeUrl(loc.websiteUri)}" target="_blank" rel="noopener">${ctx.t('website')}</a>` : '',
                    safeUrl(loc.googleMapsUri) ? html`<a href="${safeUrl(loc.googleMapsUri)}" target="_blank" rel="noopener">${ctx.t('open in maps')}</a>` : '',
                ].filter(Boolean);
                var regen = regenerateMarkup(a, ctx, name);
                return html`
                    <article class="ct-stop" data-st="activity" data-st-key="activity-${a.date}-${a.id}" data-st-activity-id="${a.id}">
                        <div class="ct-slot">Stop ${pad(a.position || a.id)}</div>
                        <div>
                            <div class="ct-stop-body">
                                <div class="ct-stop-text">
                                    <h4>${name}</h4>
                                    <p>${a.details || ''}</p>
                                    ${meta ? html`<div class="ct-meta">${meta}</div>` : ''}
                                    <div class="ct-actions">
                                        ${soon('View details')}
                                        ${regen.button}
                                        ${soon('Remove')}
                                        ${links}
                                    </div>
                                    ${regen.form}
                                </div>
                                <div class="ct-stop-photo">${ctx.part('photo', a)}</div>
                            </div>
                        </div>
                    </article>
                `;
            },

            list: function (list, ctx) {
                return html`
                    <section class="ct-list" data-st="list" data-st-key="list-${list.key}" data-st-list="${list.key}">
                        <h3>${ctx.t(list.key)}</h3>
                        <ul>${list.items.map(function (item) { return html`<li>${item}</li>`; })}</ul>
                    </section>
                `;
            },

            // After a failed or stopped run (the plan section and its Start again are missing then). The skin hides this when the plan has its own.
            restart: function (view, ctx) {
                return html`
                    <div class="ct-restart">
                        <button class="ct-btn" type="button" data-st="restart">${ctx.t(view.failed ? 'try again' : 'start again')} <span aria-hidden="true">↗</span></button>
                    </div>
                `;
            },
        },
    });

    // The widget does not hand the survey's answers to the progress template, so remember them as the form is sent
    document.addEventListener('submit', function (e) {
        var form = e.target;
        if (!form || !form.matches || !form.matches('[data-st="survey"]')) return;
        var data = new FormData(form);
        remembered = {
            arrive: data.get('arrive'), depart: data.get('depart'), adults: data.get('adults'), children: data.get('children'),
            infants: data.get('infants'), pets: data.get('pets'), budget: data.get('budget'),
        };
    }, true);

    // The controls marked data-ct-soon answer with a note in the plan's status line
    document.addEventListener('click', function (e) {
        var target = e.target && e.target.closest && e.target.closest('[data-ct-soon]');
        if (!target) return;
        e.preventDefault();
        var root = target.closest('.st-root');
        var status = root && root.querySelector('.ct-status');
        if (status) status.textContent = SOON;
    });
})();

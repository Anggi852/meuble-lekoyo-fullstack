/*! Meuble Le’Koyo — pembuka logo, versi terang (±5 detik). Murni kode: tanpa video, tanpa library, tanpa font tambahan. */
(function () {
  'use strict';
  var W = window, D = document, root = D.documentElement;
  var CFG = Object.assign({
    once: true,          // tampil sekali per kunjungan (per tab)
    bg: '#FAF6F0',       // warna latar homepage
    skip: 'Lewati',      // tulisan tombol lewati ('' = tanpa tombol)
    logoFill: 0.86,      // lebar logo belah ketupat dibanding lebar kotak logo di header
    tile: 'auto',        // kotak di belakang logo saat mendarat: 'auto' (warna kotak logo di header), sebuah warna, atau 'none'
    capture: false
  }, W.LEKOYO_INTRO || {});
  var capture = CFG.capture || /[?&]capture\b/.test(location.search);
  var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false; try { seen = !!sessionStorage.getItem('lkIntroSeen'); } catch (e) {}
  if (!capture && (reduce || (CFG.once && seen) || location.hash.length > 1)) return;
  if (!W.Path2D || !W.requestAnimationFrame) return;

  var LOGO = {"center":[210.0,203.0],"rings":{"inner":{"n":107.4,"w":4.0,"r":32.7},"outer":{"n":119.0,"w":7.4,"r":39.1}},"ypoly":[[249,100],[390,100],[390,340],[268.5,340],[265.1,301],[259.8,277],[252,275],[250,262],[248,252],[241,246],[236.5,238],[238,210],[249,192]],"contours":[[[128.58,141.33],[129.69,138.77],[132.04,135.31],[135.27,132.12],[139.05,129.61],[140.92,128.68],[144.88,127.3],[148.29,126.5],[154.21,125.98],[183.96,125.72],[185.71,125.76],[186.31,126.03],[186.65,126.6],[186.73,127.29],[186.46,129.35],[185.81,130.12],[184.22,130.82],[183.12,131.68],[180.59,134.57],[179.53,137.15],[178.77,141.98],[178.61,204.99],[178.62,242.09],[178.75,243.12],[179.24,244.03],[179.79,244.44],[189.03,247.6],[195.19,250.88],[201.02,254.73],[215.51,266.24],[220.0,269.53],[225.9,273.24],[229.06,274.71],[232.08,276.39],[236.4,277.76],[237.67,278.34],[239.37,278.7],[241.34,279.4],[246.92,279.73],[253.56,279.41],[255.16,278.74],[257.19,278.26],[259.81,277.31],[262.34,276.13],[267.0,273.05],[269.3,270.9],[271.17,268.83],[273.22,266.01],[274.28,263.82],[275.31,261.22],[276.48,257.21],[276.99,251.28],[276.43,245.01],[275.73,243.04],[275.09,240.33],[274.25,238.03],[273.27,236.17],[270.46,231.75],[265.29,225.62],[264.09,223.9],[262.79,221.43],[260.33,215.26],[259.13,212.74],[257.06,208.69],[255.24,206.14],[254.01,204.9],[252.61,203.86],[250.39,202.86],[248.33,202.48],[245.89,202.53],[245.29,202.31],[245.14,202.06],[245.45,201.16],[247.41,198.7],[249.76,196.6],[252.03,194.98],[254.14,193.76],[256.39,192.82],[261.19,191.89],[265.03,191.8],[269.18,192.43],[270.91,192.73],[273.54,193.64],[275.71,194.73],[279.01,196.68],[283.12,199.92],[286.24,203.23],[288.07,205.78],[290.34,209.68],[292.29,214.53],[292.62,216.24],[293.45,218.51],[294.08,223.36],[294.35,229.66],[294.54,230.67],[294.93,230.99],[295.15,230.86],[295.75,229.65],[296.22,229.17],[296.78,229.14],[297.06,229.67],[297.35,233.86],[297.47,239.81],[298.03,243.6],[298.4,244.14],[298.67,244.23],[299.13,243.9],[300.17,240.22],[301.34,231.19],[302.38,218.64],[303.58,211.05],[303.39,210.44],[303.16,210.31],[302.66,210.57],[301.62,212.37],[300.29,215.59],[299.32,216.47],[299.02,216.28],[300.21,205.89],[300.23,197.14],[299.16,190.23],[297.39,184.2],[296.27,181.26],[293.3,175.32],[291.19,172.12],[288.27,168.64],[284.99,166.03],[282.57,164.62],[279.57,163.7],[278.19,163.49],[276.81,163.66],[276.36,163.94],[276.43,164.11],[279.41,164.79],[282.51,166.38],[284.26,168.06],[285.23,169.91],[286.05,173.31],[286.12,174.69],[285.29,178.08],[284.31,179.93],[283.13,181.21],[281.15,182.64],[279.22,183.48],[276.81,183.86],[273.66,183.9],[270.9,183.5],[267.91,182.49],[265.47,181.14],[262.67,178.52],[260.91,175.92],[259.65,173.05],[258.99,168.9],[259.07,166.11],[259.75,161.62],[260.83,158.67],[262.4,155.95],[264.42,153.53],[266.74,151.41],[269.95,149.3],[274.21,147.74],[276.97,147.24],[280.81,147.27],[284.97,147.83],[288.01,148.62],[290.62,149.64],[294.6,151.82],[297.44,153.86],[300.52,156.7],[302.41,158.77],[304.32,161.26],[307.25,166.01],[308.26,168.24],[310.34,173.78],[311.12,177.91],[311.44,181.74],[311.48,186.64],[310.92,194.31],[311.02,194.86],[311.41,194.72],[311.85,194.2],[313.45,191.51],[315.7,188.83],[318.47,186.72],[321.08,185.73],[324.21,185.46],[326.59,185.96],[327.82,186.62],[328.88,187.53],[331.06,190.24],[332.37,194.22],[332.94,197.67],[333.0,200.82],[332.19,207.77],[331.36,211.53],[330.27,214.85],[326.7,222.04],[323.13,227.64],[321.08,230.47],[317.27,235.03],[311.74,240.87],[311.23,241.33],[310.64,241.38],[310.14,240.57],[309.87,237.44],[309.74,233.94],[310.09,229.41],[310.91,225.29],[311.74,222.25],[312.93,218.59],[315.43,212.49],[315.41,211.9],[315.0,211.89],[312.58,216.03],[310.72,220.91],[310.39,222.27],[309.61,223.82],[308.7,226.82],[306.27,237.37],[304.15,244.75],[302.25,248.86],[300.33,252.18],[296.45,257.13],[295.9,257.47],[295.33,257.29],[295.06,256.7],[294.61,250.77],[293.85,245.22],[293.5,243.87],[293.11,243.46],[292.89,243.52],[292.55,244.42],[292.33,247.91],[291.73,251.0],[291.35,254.48],[290.29,258.53],[288.61,262.33],[287.29,265.93],[284.36,271.48],[280.32,277.17],[277.54,280.3],[272.61,285.27],[267.42,289.41],[260.82,293.32],[255.95,295.26],[252.63,296.32],[248.48,296.98],[243.6,297.34],[238.71,297.06],[233.9,296.18],[226.43,293.25],[219.81,289.39],[211.68,283.36],[204.6,277.12],[202.12,274.66],[193.11,266.93],[188.09,263.13],[184.55,260.89],[180.29,258.47],[174.53,255.94],[169.77,254.78],[165.96,254.32],[161.42,254.51],[159.38,255.01],[157.08,255.85],[155.25,256.88],[153.27,258.31],[151.63,260.12],[150.67,261.55],[150.64,261.84],[151.02,262.04],[153.74,260.57],[155.45,260.2],[156.84,260.13],[160.67,260.52],[163.95,261.69],[166.47,263.55],[168.54,265.91],[169.25,267.12],[170.19,269.37],[170.88,273.15],[170.94,275.25],[170.18,279.02],[168.33,282.77],[166.26,285.13],[163.98,286.73],[160.07,288.25],[158.35,288.47],[154.5,288.33],[151.52,287.35],[149.67,286.36],[147.78,284.82],[145.93,282.72],[144.69,280.62],[143.42,277.37],[142.76,273.94],[142.68,270.44],[142.88,268.0],[143.57,264.57],[144.85,260.94],[146.75,257.21],[149.73,253.33],[151.73,251.36],[155.98,248.31],[158.11,246.5],[159.18,244.71],[159.59,243.02],[159.75,235.32],[159.6,170.92],[159.73,145.36],[159.41,141.88],[158.26,138.22],[157.43,136.68],[155.86,134.8],[154.8,133.89],[152.66,132.74],[149.24,132.03],[147.85,131.96],[143.74,132.71],[139.73,134.78],[137.03,136.99],[135.81,138.25],[135.5,139.15],[135.91,139.46],[139.29,137.8],[142.07,137.48],[145.55,137.76],[148.17,138.72],[150.25,140.0],[152.24,141.95],[154.26,145.19],[155.19,148.19],[155.49,152.02],[155.05,155.49],[154.37,157.47],[152.13,161.0],[149.74,163.04],[147.31,164.42],[144.29,165.3],[141.15,165.41],[139.41,165.24],[137.03,164.64],[134.48,163.52],[131.74,161.36],[130.77,160.35],[129.58,158.64],[128.66,156.75],[127.77,154.1],[127.53,152.73],[127.57,145.39]],[[185.69,200.08],[186.18,199.19],[186.77,198.83],[189.86,198.32],[192.42,197.25],[194.75,195.71],[196.54,194.07],[199.28,190.44],[201.36,186.04],[201.75,184.34],[202.37,182.72],[203.19,177.18],[203.81,163.54],[204.68,159.08],[205.35,157.47],[206.74,152.79],[207.84,150.23],[208.74,148.73],[211.59,144.77],[213.89,142.63],[215.32,141.63],[218.1,140.15],[219.73,139.51],[223.87,138.82],[227.68,139.25],[229.36,139.76],[231.53,140.88],[233.68,142.66],[235.29,144.51],[236.23,145.98],[237.36,148.54],[238.32,152.62],[238.4,155.42],[238.18,157.85],[237.21,161.21],[236.24,163.46],[235.26,164.91],[233.02,167.11],[231.26,168.24],[228.95,169.05],[227.56,169.22],[224.77,169.19],[221.74,168.32],[220.21,167.49],[218.16,165.6],[216.91,163.91],[215.68,161.02],[215.38,158.6],[215.52,155.11],[216.14,152.43],[216.03,152.22],[215.53,152.32],[214.19,153.42],[212.77,155.4],[211.68,157.58],[211.3,159.63],[210.62,161.61],[210.27,172.11],[209.34,184.68],[208.31,188.72],[206.56,192.89],[205.51,195.09],[205.43,196.03],[205.96,196.37],[208.72,196.73],[209.97,197.32],[211.33,197.64],[213.5,198.72],[215.57,200.02],[219.29,203.71],[221.27,206.59],[222.4,208.75],[223.44,211.34],[224.71,216.05],[225.38,217.66],[226.13,220.71],[227.31,226.18],[227.71,228.95],[228.3,230.97],[228.59,233.75],[229.22,236.11],[230.69,246.86],[231.63,250.23],[232.83,252.74],[233.61,253.9],[234.13,254.34],[235.1,254.72],[236.13,254.73],[237.12,254.41],[237.69,254.01],[238.33,253.2],[239.02,251.6],[239.83,251.15],[240.93,251.91],[242.26,253.95],[242.42,254.97],[242.24,256.0],[241.06,258.53],[240.09,259.99],[237.58,262.41],[235.79,263.51],[233.56,264.5],[230.88,265.32],[229.5,265.53],[226.35,265.54],[224.28,265.17],[220.97,264.07],[218.2,262.57],[216.63,261.19],[214.73,259.14],[213.8,257.66],[211.8,253.6],[210.74,250.65],[209.64,245.52],[209.34,242.39],[208.64,239.68],[208.37,236.54],[207.65,233.84],[207.39,231.06],[206.23,224.15],[205.36,220.42],[204.69,218.81],[204.31,217.1],[202.33,211.88],[200.01,208.4],[197.52,205.97],[195.43,204.7],[193.24,203.66],[189.49,202.84],[186.37,202.5],[185.71,201.8]],[[262.57,273.26],[262.32,273.17],[262.27,272.64],[264.07,268.87],[265.31,264.48],[266.21,258.95],[266.27,255.45],[265.64,253.1],[265.26,250.71],[264.86,250.45],[264.54,251.27],[264.92,254.03],[265.02,256.48],[264.43,261.0],[263.81,263.73],[262.94,266.03],[260.8,270.04],[260.17,270.85],[259.71,270.86],[259.58,270.27],[259.75,263.61],[259.45,258.71],[258.48,254.63],[257.45,251.65],[256.3,249.48],[253.41,245.1],[249.8,240.37],[246.63,237.11],[244.95,235.84],[242.8,234.66],[239.49,233.75],[239.33,233.49],[239.4,232.86],[240.03,232.04],[241.61,230.66],[243.07,229.69],[244.93,228.71],[247.23,227.88],[250.68,227.28],[253.48,227.36],[255.91,227.75],[258.87,228.8],[261.06,229.91],[262.56,230.8],[264.71,232.6],[267.98,236.25],[269.37,238.27],[271.18,241.67],[272.56,245.27],[273.58,248.98],[273.77,253.88],[273.62,257.03],[273.36,258.41],[272.0,262.39],[269.11,267.19],[267.4,269.4],[265.69,271.16],[264.1,272.54]],[[274.84,270.05],[274.9,269.66],[275.68,268.54],[277.28,266.71],[279.07,263.73],[281.19,259.31],[283.34,252.65],[284.26,247.12],[284.43,241.52],[284.19,238.38],[283.43,233.53],[281.21,225.79],[280.23,223.18],[278.6,220.1],[278.61,219.51],[278.79,219.39],[279.28,219.69],[280.35,221.03],[280.8,222.33],[283.35,227.29],[284.15,229.61],[286.38,240.23],[286.43,245.83],[285.25,252.73],[284.24,256.45],[283.3,259.08],[280.31,264.18],[276.38,269.02]]],"kc":[189.09,208.76],"yc":[284.78,222.06]};
  var FONT = {"upm":1000,"asc":900,"desc":-302,"g":{"M":{"a":881,"d":"M677 573L421 0L407 0L156 550L156 147Q156 71 174 46.5Q192 22 250 19L250 0L15 0L15 19Q77 23 94.5 46.5Q112 70 112 147L112 553Q112 608 95.5 623.5Q79 639 17 643L17 662L215 662L446 157L667 662L866 662L866 643Q810 638 794.5 622Q779 606 779 553L779 109Q779 56 795 39.5Q811 23 866 19L866 0L586 0L586 19Q645 23 661 40.5Q677 58 677 120L677 573Z"},"E":{"a":610,"d":"M204 80Q204 51 220.5 44Q237 37 309 37L336 37Q443 37 489 62.5Q535 88 572 169L600 169L555 0L15 0L15 19Q70 23 86 39.5Q102 56 102 109L102 553Q102 606 86 622.5Q70 639 15 643L15 662L546 662L549 519L524 519Q511 586 484 605Q457 624 372 624L237 624Q217 624 210.5 617.5Q204 611 204 590L204 368L358 368Q422 368 440.5 387.5Q459 407 468 463L491 463L491 231L468 231Q458 293 439 310Q420 327 358 327L204 327L204 80Z"},"U":{"a":721,"d":"M207 233Q207 133 244.5 81.5Q282 30 379 30Q435 30 480 51.5Q525 73 545 109Q568 152 568 245L568 515Q568 590 550 614.5Q532 639 474 643L474 662L706 662L706 643Q644 635 628 613Q612 591 612 515L612 254Q612 195 601.5 151Q591 107 564.5 67.5Q538 28 485.5 7Q433 -14 356 -14Q228 -14 166.5 48.5Q105 111 105 241L105 553Q105 608 89.5 623Q74 638 15 643L15 662L298 662L298 643Q238 638 222.5 622.5Q207 607 207 553L207 233Z"},"B":{"a":631,"d":"M591 180Q591 150 580 121Q569 92 543.5 63.5Q518 35 468 17.5Q418 0 349 0L15 0L15 19Q77 21 94 37Q111 53 111 109L111 553Q111 608 94.5 623.5Q78 639 15 643L15 662L295 662Q557 662 557 492Q557 459 545 433.5Q533 408 520.5 394.5Q508 381 482 369Q456 357 449 355.5Q442 354 420 348Q443 342 454.5 339Q466 336 496.5 322Q527 308 544 292Q561 276 576 246.5Q591 217 591 180ZM276 37Q321 37 354 43Q387 49 416 63.5Q445 78 460.5 107Q476 136 476 179Q476 220 460.5 248.5Q445 277 423 292Q401 307 362 315Q323 323 293 324.5Q263 326 213 326L213 78Q213 54 226 45.5Q239 37 276 37ZM213 366L308 366Q378 366 416.5 397.5Q455 429 455 488Q455 555 410 590Q365 625 279 625L235 625Q213 625 213 595L213 366Z"},"L":{"a":611,"d":"M357 39Q383 39 405.5 42Q428 45 445 48.5Q462 52 478 60Q494 68 504 73Q514 78 524.5 89.5Q535 101 540.5 106Q546 111 553 124.5Q560 138 562 142Q564 146 570 159.5Q576 173 576 174L601 174L553 0L15 0L15 19Q70 23 86 39.5Q102 56 102 109L102 553Q102 606 86 622.5Q70 639 15 643L15 662L297 662L297 643Q238 639 221 622.5Q204 606 204 553L204 80Q204 54 219.5 46.5Q235 39 290 39L357 39Z"},"\u2019":{"a":200,"d":"M116 572Q116 572 107.5 570Q99 568 89 568Q62 568 46 582Q30 596 30 619Q30 644 46.5 660Q63 676 89 676Q123 676 146 650.5Q169 625 169 587Q169 542 138 500Q107 458 57 433L48 452Q130 508 130 558Q130 572 116 572Z"},"K":{"a":709,"d":"M394 643L394 662L656 662L656 643Q604 639 578.5 626.5Q553 614 504 565L314 377L547 127Q615 54 640 37Q665 20 704 19L704 0L399 0L399 19Q402 19 411 19.5Q420 20 425 20.5Q430 21 437.5 22Q445 23 450 24.5Q455 26 459.5 28.5Q464 31 466.5 34.5Q469 38 469 42Q469 60 432.5 108Q396 156 339 212L233 317L207 296L207 109Q207 54 222.5 38.5Q238 23 297 19L297 0L15 0L15 19Q74 23 89.5 40.5Q105 58 105 120L105 553Q105 606 89 622.5Q73 639 15 643L15 662L299 662L299 643Q238 639 222.5 623.5Q207 608 207 553L207 348L384 509Q462 581 462 612Q462 627 452.5 633.5Q443 640 420 642Q406 642 394 643Z"},"O":{"a":724,"d":"M356 -14Q221 -14 128 81.5Q35 177 35 331Q35 482 127 579Q219 676 362 676Q506 676 597.5 579.5Q689 483 689 327Q689 176 596.5 81Q504 -14 356 -14ZM575 328Q575 400 561 456Q547 512 525.5 546Q504 580 475 602Q446 624 418.5 632Q391 640 362 640Q313 640 274 619Q235 598 212.5 566.5Q190 535 175 492Q160 449 154.5 409.5Q149 370 149 329Q149 278 159 229Q169 180 191 131Q213 82 256.5 52Q300 22 360 22Q421 22 465.5 52Q510 82 532.5 131Q555 180 565 229Q575 278 575 328Z"},"Y":{"a":701,"d":"M691 662L691 643Q652 640 624 617.5Q596 595 553 529L405 303L405 109Q405 52 423 36.5Q441 21 508 19L508 0L202 0L202 19Q270 22 286.5 38.5Q303 55 303 120L303 294L172 486Q122 559 96 590.5Q70 622 53 632Q36 642 10 643L10 662L290 662L290 643Q219 638 219 613Q219 594 236 569L384 347L527 573Q541 596 541 610Q541 628 526 635Q511 642 472 643L472 662L691 662Z"}}};

  root.classList.add('lk-intro-on');
  var css = D.createElement('style');
  css.textContent =
    'html.lk-intro-on{overflow:hidden}' +
    'html.lk-intro-on::after{content:"";position:fixed;top:0;right:0;bottom:0;left:0;background:' + CFG.bg + ';z-index:2147483000}' +
    'html.lk-intro-ready::after{display:none}' +
    'html.lk-intro-on [data-intro=logo],html.lk-intro-on [data-intro=brand],html.lk-intro-on [data-intro-reveal]{opacity:0}' +
    '#lk-intro{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483001}' +
    '#lk-intro .lk-ground,#lk-intro .lk-bg{position:absolute;top:0;right:0;bottom:0;left:0}' +
    '#lk-intro .lk-ground,#lk-intro .lk-warm,#lk-intro canvas{will-change:opacity}' +
    '#lk-intro .lk-bg{background:#F1E9DA}' +
    '#lk-intro .lk-warm{position:absolute;opacity:0;background:radial-gradient(circle closest-side,rgb(236,196,112),rgba(236,196,112,0))}' +
    '#lk-intro canvas{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none}' +
    '#lk-intro .lk-skip{position:absolute;right:20px;bottom:20px;padding:9px 18px;border-radius:999px;cursor:pointer;pointer-events:auto;' +
    'font:600 13px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.04em;color:#1B130D;background:rgba(255,255,255,.65);border:1px solid rgba(27,19,13,.16)}' +
    '.lk-w{display:inline-block;vertical-align:bottom;padding-bottom:.14em;margin-bottom:-.14em}.lk-w>span{display:inline-block}' +
    'html.lk-intro-on .lk-w{clip-path:inset(-.6em -.6em 0 -.6em)}';
  D.head.appendChild(css);

  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var lerp = function (a, b, u) { return a + (b - a) * u; };
  var prog = function (t, a, b) { return clamp((t - a) / (b - a)); };
  var env = function (t, t0, dec) { return t >= t0 ? Math.exp(-(t - t0) * dec) : 0; };
  var out2 = function (x) { return 1 - (1 - x) * (1 - x); };
  var io2 = function (x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  var out3 = function (x) { return 1 - Math.pow(1 - x, 3); };
  var io3 = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var outBack = function (x) { var s = 1.70158; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
  var flyEase = function (x) { return (1 - Math.cos(Math.PI * x)) / 2; };
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6d2b79f5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  var EV = {
    ringOuter: 0.12, ringInner: 0.22, meet: 0.85,
    kDraw: [0.85, 1.5], kFill: [1.2, 1.7],
    yDraw: [1.45, 1.95], yFill: [1.75, 2.25],
    hit: 2.4,
    meuble: 2.7, letters: 2.85, letterStep: 0.075,
    kLink: 3.5, yLink: 3.68, shine: 3.7,
    land: [4.2, 5.1], reveal: 4.55, end: 5.6
  };
  var rng = mulberry32(20), DUST = [], BURST = [], SPRAY = [], TWINK = [], i;
  for (i = 0; i < 70; i++) { var z = rng(); DUST.push({ x: rng(), y: rng(), z: z, s: 0.8 + z * z * 7, v: 8 + z * 26, ph: rng() * 6.283, tw: 0.6 + rng() * 1.8, t0: 0.08 + rng() * 1.1 }); }
  for (i = 0; i < 70; i++) BURST.push({ a: rng() * Math.PI * 2, v: 300 + rng() * 900, s: 1.2 + rng() * 2.6, life: 0.7 + rng() * 1.1, drag: 2 + rng() * 2 });
  for (i = 0; i < 18; i++) SPRAY.push({ a: Math.PI / 2 + (rng() - 0.5) * 2.6, v: 80 + rng() * 260, s: 1 + rng() * 2, life: 0.4 + rng() * 0.5 });
  for (i = 0; i < 16; i++) TWINK.push({ t: EV.hit + 0.35 + i * 0.1 + rng() * 0.06, c: rng() < 0.75 ? 0 : 1, f: rng(), s: 0.6 + rng() * 0.7 });
  var NOTES = [0, 1, 2, 3].map(function (k) { return EV.kDraw[0] + k * 0.15; }).concat([0, 1, 2].map(function (k) { return EV.yDraw[0] + k * 0.15; }));
  var APOS = '\u2019';
  var LETTERS = ['L', 'E', APOS, 'K', 'O', 'Y', 'O'].map(function (g, k) { return { g: g, t: EV.letters + k * EV.letterStep, soft: g === APOS }; });

  function mkPoly(pts) {
    var n = pts.length, cum = new Float64Array(n + 1);
    for (var k = 1; k <= n; k++) { var a = pts[k - 1], b = pts[k % n]; cum[k] = cum[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]); }
    return { pts: pts, cum: cum, len: cum[n] };
  }
  function idxAt(P, s) { var lo = 0, hi = P.pts.length; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (P.cum[mid] <= s) lo = mid; else hi = mid; } return lo; }
  function pointAt(P, s) {
    s = ((s % P.len) + P.len) % P.len;
    var k = idxAt(P, s), n = P.pts.length, a = P.pts[k], b = P.pts[(k + 1) % n];
    var seg = P.cum[k + 1] - P.cum[k], f = seg > 0 ? (s - P.cum[k]) / seg : 0;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  function tracePart(x, P, a, b) {
    if (b - a < 1e-4) return;
    var n = P.pts.length, L = P.len, p0 = pointAt(P, a); x.moveTo(p0[0], p0[1]);
    var base = Math.floor(a / L) * L, k = idxAt(P, a - base) + 1;
    for (var g = 0; g < 4 * n + 8; g++) { var sv = base + P.cum[k]; if (sv >= b) break; var v = P.pts[k % n]; x.lineTo(v[0], v[1]); k++; if (k > n) { k = 1; base += L; } }
    var p1 = pointAt(P, b); x.lineTo(p1[0], p1[1]);
  }
  var OX = LOGO.center[0], OY = LOGO.center[1];
  function ringPoly(n, r) {
    var c = Math.SQRT2 * (n - r), pts = [], corners = [-90, 0, 90, 180, 270];
    for (var k = 0; k < corners.length; k++) {
      var phi = corners[k] * Math.PI / 180, from = k === 0 ? 0 : -45, to = k === corners.length - 1 ? 0 : 45;
      for (var d = from; d <= to - (k === corners.length - 1 ? 1e-9 : 0); d += 3) { var th = phi + d * Math.PI / 180; pts.push([OX + c * Math.cos(phi) + r * Math.cos(th), OY + c * Math.sin(phi) + r * Math.sin(th)]); }
    }
    pts.pop(); return mkPoly(pts);
  }
  function pip(p, poly) {
    var ins = false;
    for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      var xi = poly[a][0], yi = poly[a][1], xj = poly[b][0], yj = poly[b][1];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }

  var CONT = LOGO.contours.map(mkPoly);
  var SHAPE = new Path2D(); LOGO.contours.forEach(function (c) { SHAPE.moveTo(c[0][0], c[0][1]); for (var k = 1; k < c.length; k++) SHAPE.lineTo(c[k][0], c[k][1]); SHAPE.closePath(); });
  var REG_K = new Path2D(); REG_K.rect(-60, -60, 560, 500); REG_K.moveTo(LOGO.ypoly[0][0], LOGO.ypoly[0][1]); LOGO.ypoly.slice(1).forEach(function (p) { REG_K.lineTo(p[0], p[1]); }); REG_K.closePath();
  var REG_Y = new Path2D(); LOGO.ypoly.forEach(function (p, k) { var px = p[0] - (p[0] < 270 && p[1] > 270 ? 1.2 : 0); if (k) REG_Y.lineTo(px, p[1]); else REG_Y.moveTo(px, p[1]); }); REG_Y.closePath();
  var RO = LOGO.rings.outer, RI = LOGO.rings.inner;
  var RINGS = [{ P: ringPoly(RO.n, RO.r), w: RO.w, t0: EV.ringOuter }, { P: ringPoly(RI.n, RI.r), w: RI.w, t0: EV.ringInner }];
  var MARK = 2 * (Math.SQRT2 * (RO.n - RO.r) + RO.r + RO.w / 2);
  var K_C = LOGO.kc, Y_C = LOGO.yc, YPIVOT = [262.5, 289];
  var RUNS = [];
  CONT.forEach(function (P, ci) {
    var lab = P.pts.map(function (p) { return pip(p, LOGO.ypoly); }), n = lab.length, cuts = [], k;
    for (k = 0; k < n; k++) if (lab[k] !== lab[(k + n - 1) % n]) cuts.push(k);
    if (!cuts.length) {
      var isY = lab[0], best = 0;
      for (k = 0; k < n; k++) if (isY ? P.pts[k][1] > P.pts[best][1] : P.pts[k][1] < P.pts[best][1]) best = k;
      RUNS.push({ ci: ci, y: isY, closed: true, anchor: P.cum[best] }); return;
    }
    for (var c = 0; c < cuts.length; c++) {
      var i0 = cuts[c], i1 = cuts[(c + 1) % cuts.length], s0 = P.cum[i0], s1 = i1 > i0 ? P.cum[i1] : P.cum[i1] + P.len, bi = i0, by = Infinity;
      for (k = i0; k !== i1; k = (k + 1) % n) if (P.pts[k][1] < by) { by = P.pts[k][1]; bi = k; }
      var a = P.cum[bi]; if (a < s0) a += P.len;
      RUNS.push({ ci: ci, y: lab[i0], closed: false, s0: s0, s1: s1, anchor: a });
    }
  });
  function engrave(x, isY, p) {
    var tips = [];
    if (p <= 0) return tips;
    x.beginPath();
    RUNS.forEach(function (R) {
      if (R.y !== isY) return;
      var P = CONT[R.ci], a, b;
      if (R.closed) { var h = p * P.len / 2; tracePart(x, P, R.anchor - h, R.anchor + h); if (p < 1) tips.push(pointAt(P, R.anchor - h), pointAt(P, R.anchor + h)); }
      else if (!isY) { a = R.anchor - p * (R.anchor - R.s0); b = R.anchor + p * (R.s1 - R.anchor); tracePart(x, P, a, b); if (p < 1) tips.push(pointAt(P, a), pointAt(P, b)); }
      else { a = R.s0 + p * (R.anchor - R.s0); b = R.s1 - p * (R.s1 - R.anchor); tracePart(x, P, R.s0, a); tracePart(x, P, b, R.s1); if (p < 1) tips.push(pointAt(P, a), pointAt(P, b)); }
    });
    x.stroke();
    return tips;
  }
  function ringPart(x, R, p) { var h = p * R.P.len / 2; x.beginPath(); if (p >= 1) { tracePart(x, R.P, 0, R.P.len); x.closePath(); } else tracePart(x, R.P, -h, h); }

  var GL = {};
  Object.keys(FONT.g).forEach(function (ch) {
    var cmds = [], re = /([MLQZ])([^MLQZ]*)/g, m;
    while ((m = re.exec(FONT.g[ch].d))) { var s = m[2].trim(); cmds.push([m[1]].concat(s ? s.split(/[\s,]+/).map(Number) : [])); }
    GL[ch] = { a: FONT.g[ch].a / FONT.upm, c: cmds };
  });
  function glyph(x, ch, px, base, size) {
    var c = GL[ch].c, k = size / FONT.upm;
    for (var n = 0; n < c.length; n++) {
      var o = c[n];
      if (o[0] === 'M') x.moveTo(px + o[1] * k, base - o[2] * k);
      else if (o[0] === 'L') x.lineTo(px + o[1] * k, base - o[2] * k);
      else if (o[0] === 'Q') x.quadraticCurveTo(px + o[1] * k, base - o[2] * k, px + o[3] * k, base - o[4] * k);
      else x.closePath();
    }
  }
  function spaced(chars, tr, size) {
    var w = chars.map(function (c) { return GL[c].a * size; }), gaps = [], total = 0, k;
    for (k = 0; k < chars.length - 1; k++) gaps.push(tr * (chars[k + 1] === APOS ? 0.15 : chars[k] === APOS ? 0.5 : 1));
    w.concat(gaps).forEach(function (v) { total += v; });
    return { w: w, gaps: gaps, total: total };
  }

  function layout() {
    var w = W.innerWidth, h = W.innerHeight, wide = w / h > 1.2;
    var big = wide ? h * 0.085 : Math.min(w * 0.095, h * 0.06), small = big * 0.37;
    var half = wide ? h * 0.235 : Math.min(w * 0.36, h * 0.3);
    var g1 = big * 0.85, g2 = big * 0.42, cap = big * 0.66;
    var top = (h - (2 * half + g1 + small + g2 + cap)) / 2 - h * 0.01, cy = top + half, my = cy + half + g1 + small / 2;
    return { w: w, h: h, wide: wide, big: big, small: small, half: half, sc: half / 155, cap: cap, cx: w / 2, cy: cy, my: my,
      kb: my + small / 2 + g2 + cap, unit: half / 254, blur: (wide ? h : w) * 0.02 };
  }

  var groundA = function (t) { return 1 - io2(prog(t, EV.land[0] + 0.15, EV.land[0] + 0.65)); };
  var cam = function (t) { return 1 + 0.03 * io2(clamp(t / EV.land[0])); };
  var calm = function (t) { return 1 - prog(t, EV.land[0], EV.land[0] + 0.4); };
  var popK = function (t) { var a = t - EV.hit; return a >= 0 ? 1 + 0.055 * Math.exp(-a * 5) * Math.cos(a * 12) : 1; };
  var logoK = function (t) { return popK(t) + (t > EV.hit ? 0.006 * Math.sin((t - EV.hit) * 2.2) * calm(t) : 0); };
  var ySway = function (t) { return 0.012 * Math.sin((t - EV.hit) * 2.1) * io2(prog(t, EV.hit, EV.hit + 1.2)) * calm(t); };
  function camT(x, L, t) { var c = cam(t); x.translate(L.w / 2, L.h / 2); x.scale(c, c); x.translate(-L.w / 2, -L.h / 2); }
  function logoT(x, L, t) { var k = L.sc * logoK(t); x.translate(L.cx, L.cy); x.scale(k, k); x.translate(-OX, -OY); }
  function flightT(x, F) { x.translate(F.x, F.y); x.scale(F.f, F.f); x.translate(-F.px, -F.py); }
  function fly(F, X, Y) { return [F.x + (X - F.px) * F.f, F.y + (Y - F.py) * F.f]; }
  function toScreen(L, t, F, sx, sy) {
    var k = L.sc * logoK(t), c = cam(t);
    return fly(F, L.w / 2 + (L.cx + (sx - OX) * k - L.w / 2) * c, L.h / 2 + (L.cy + (sy - OY) * k - L.h / 2) * c);
  }

  var tileLum = {};
  function lum(col) {
    if (col in tileLum) return tileLum[col];
    var c = D.createElement('canvas'); c.width = c.height = 1; var x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 1, 1);
    var d = x.getImageData(0, 0, 1, 1).data;
    return (tileLum[col] = d[3] < 128 ? 1 : (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255);
  }
  function readTarget() {
    if (!logoReal) return null;
    var r = logoReal.getBoundingClientRect(), size = Math.min(r.width, r.height);
    if (!(size > 2) || r.bottom < 0 || r.top > W.innerHeight) return null;
    var cs = getComputedStyle(logoReal), tile = null;
    if (CFG.tile && CFG.tile !== 'none') {
      tile = CFG.tile === 'auto' ? cs.backgroundColor : CFG.tile;
      if (!tile || tile === 'transparent' || /^rgba\(.*,\s*0\)$/.test(tile)) tile = null;
    }
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, size: size, rad: parseFloat(cs.borderTopLeftRadius) || 0, tile: tile };
  }
  function flight(L, t) {
    var lu = flyEase(prog(t, EV.land[0], EV.land[1])), c = cam(t), S0 = L.sc * logoK(t) * c;
    var px = L.w / 2 + (L.cx - L.w / 2) * c, py = L.h / 2 + (L.cy - L.h / 2) * c;
    var F = { lu: lu, f: 1, x: px, y: py, px: px, py: py, tile: null, tileA: 0, tileS: 0, tileR: 0, mix: 0, fade: 1, target: false };
    if (lu <= 0) return F;
    var T = readTarget();
    if (T) {
      var S1 = T.size * CFG.logoFill / MARK, s = S0 * Math.pow(S1 / S0, lu);
      F.target = true; F.f = s / S0;
      F.x = lerp(px, T.cx, lu); F.y = lerp(py, T.cy, lu) - Math.sin(Math.PI * lu) * L.h * 0.03;
      if (T.tile) {
        F.tile = T.tile; F.tileA = out2(prog(lu, 0.5, 0.82)); F.tileS = T.size * s / S1; F.tileR = T.rad * s / S1;
        F.mix = lum(T.tile) < 0.45 ? F.tileA : 0;
      }
    } else {
      F.f = 1 - 0.12 * lu; F.fade = 1 - lu;
    }
    return F;
  }

  var GOLD_L = [[226, 188, 85], [204, 154, 44], [186, 134, 27], [162, 111, 16], [201, 154, 52]];
  var GOLD_D = [[248, 216, 110], [238, 191, 53], [229, 174, 37], [211, 154, 26], [237, 195, 74]];
  var GOLD_O = [0, 0.28, 0.55, 0.8, 1];
  function goldGrad(x, mix) {
    var key = Math.round(mix * 64);
    if (x.lkGold && x.lkGoldKey === key) return x.lkGold;
    var g = x.createLinearGradient(80, 55, 345, 352), m = key / 64;
    for (var k = 0; k < 5; k++) g.addColorStop(GOLD_O[k], 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(lerp(GOLD_L[k][j], GOLD_D[k][j], m)); }).join(',') + ')');
    x.lkGold = g; x.lkGoldKey = key; return g;
  }
  function textGrad(x, y0, y1) {
    var g = x.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#DDB451'); g.addColorStop(0.42, '#C79628'); g.addColorStop(0.72, '#B07E16'); g.addColorStop(1, '#8C620C');
    return g;
  }
  function bevel(x, path) {
    x.save(); x.clip(path); x.lineJoin = 'round';
    x.translate(0.7, 0.85); x.strokeStyle = 'rgba(255,247,210,0.55)'; x.lineWidth = 1.3; x.stroke(path);
    x.translate(-1.4, -1.7); x.strokeStyle = 'rgba(105,58,0,0.42)'; x.lineWidth = 1.6; x.stroke(path);
    x.restore();
  }
  var wave = function (xx, t, amp) { return amp * (Math.sin(xx * 0.11 + t * 8) + 0.5 * Math.sin(xx * 0.23 - t * 5.3)); };
  function moltenFill(x, t, region, rule, pf, yBot, yTop, mix) {
    if (pf <= 0) return;
    var level = lerp(yBot, yTop, io2(pf)), amp = 2.4 * (1 - pf * pf), xx;
    x.save(); x.clip(region, rule);
    if (pf < 1) { var lp = new Path2D(); lp.moveTo(100, 420); for (xx = 100; xx <= 360; xx += 3) lp.lineTo(xx, level + wave(xx, t, amp)); lp.lineTo(360, 420); lp.closePath(); x.clip(lp); }
    x.fillStyle = goldGrad(x, mix); x.fill(SHAPE); bevel(x, SHAPE);
    x.restore();
    if (pf < 1) {
      x.save(); x.clip(region, rule); x.clip(SHAPE); x.beginPath();
      for (xx = 100; xx <= 360; xx += 3) { var yy = level + wave(xx, t, amp); if (xx === 100) x.moveTo(xx, yy); else x.lineTo(xx, yy); }
      x.lineCap = 'round'; x.strokeStyle = 'rgba(255,236,170,0.35)'; x.lineWidth = 5; x.stroke();
      x.strokeStyle = 'rgba(255,250,225,0.95)'; x.lineWidth = 1.2; x.stroke();
      x.restore();
    }
  }
  function drawRings(x, t, mix) {
    RINGS.forEach(function (R) {
      var p = io3(prog(t, R.t0, EV.meet)); if (p <= 0) return;
      x.lineJoin = 'round'; x.lineCap = p >= 1 ? 'butt' : 'round';
      x.save(); x.translate(0.45, 0.6); ringPart(x, R, p); x.strokeStyle = 'rgba(95,55,0,0.55)'; x.lineWidth = R.w; x.stroke(); x.restore();
      ringPart(x, R, p); x.strokeStyle = goldGrad(x, mix); x.lineWidth = R.w; x.stroke();
      x.save(); x.translate(-R.w * 0.16, -R.w * 0.2); ringPart(x, R, p); x.strokeStyle = 'rgba(255,246,205,0.32)'; x.lineWidth = R.w * 0.32; x.stroke(); x.restore();
    });
  }
  function ringTips(t) {
    var tips = [];
    RINGS.forEach(function (R) { var q = prog(t, R.t0, EV.meet); if (q <= 0 || q >= 1) return; var h = io3(q) * R.P.len / 2; tips.push(pointAt(R.P, -h), pointAt(R.P, h)); });
    return tips;
  }
  function drawMonogram(x, t, mix) {
    var kd = prog(t, EV.kDraw[0], EV.kDraw[1]), yd = prog(t, EV.yDraw[0], EV.yDraw[1]);
    moltenFill(x, t, REG_K, 'evenodd', prog(t, EV.kFill[0], EV.kFill[1]), 302, 120, mix);
    x.save();
    var sw = ySway(t);
    if (sw) { x.translate(YPIVOT[0], YPIVOT[1]); x.rotate(sw); x.translate(-YPIVOT[0], -YPIVOT[1]); }
    moltenFill(x, t, REG_Y, 'nonzero', prog(t, EV.yFill[0], EV.yFill[1]), 305, 142, mix);
    x.restore();
    var tips = [], kA = 1 - prog(t, EV.kFill[1] - 0.06, EV.kFill[1] + 0.28), yA = 1 - prog(t, EV.yFill[1] - 0.06, EV.yFill[1] + 0.28);
    x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = 'rgba(150,102,22,0.95)'; x.lineWidth = 1.05;
    if (kA > 0 && kd > 0) { x.globalAlpha = kA; tips = tips.concat(engrave(x, false, io2(kd))); }
    if (yA > 0 && yd > 0) { x.globalAlpha = yA; tips = tips.concat(engrave(x, true, io2(yd))); }
    x.globalAlpha = 1;
    return tips;
  }
  var SOFT = {}, softKey = '';
  function softGlyph(g, L) {
    var key = L.big + '@' + dpr; if (key !== softKey) { SOFT = {}; softKey = key; }
    if (SOFT[g]) return SOFT[g];
    var big = L.big, pad = big * 0.3, ox = -pad, oy = -(0.8 * big + pad);
    var sw = Math.ceil((GL[g].a * big + 2 * pad) * dpr), sh = Math.ceil((0.9 * big + 2 * pad) * dpr), src = scratch('gsrc', sw, sh), x = src.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, sw, sh); x.setTransform(dpr, 0, 0, dpr, -ox * dpr, -oy * dpr);
    x.fillStyle = textGrad(x, -L.cap * 1.05, big * 0.05); x.beginPath(); glyph(x, g, 0, 0, big); x.fill();
    var b = blurred(src, sw, sh, sw, sh, big * 0.07 * dpr, 'g' + g);
    return (SOFT[g] = { c: b.c, w: b.w, h: b.h, ox: ox, oy: oy, dw: sw / dpr, dh: sh / dpr });
  }
  var boxes = [];
  function drawName(x, L, t, na) {
    boxes = [];
    var am = prog(t, EV.meuble, EV.meuble + 0.5), px, k;
    if (am > 0 && na > 0) {
      var mc = ['M', 'E', 'U', 'B', 'L', 'E'], sp = spaced(mc, lerp(1.2, 0.8, out3(am)) * L.small, L.small);
      px = L.cx - sp.total / 2;
      x.globalAlpha = out2(am) * na; x.fillStyle = textGrad(x, L.my - L.small * 0.4, L.my + L.small * 0.4); x.beginPath();
      for (k = 0; k < mc.length; k++) { glyph(x, mc[k], px, L.my + 0.3 * L.small, L.small); px += sp.w[k] + (sp.gaps[k] || 0); }
      x.fill();
      x.globalAlpha = na;
      var lp = io3(prog(t, EV.meuble + 0.03, EV.meuble + 0.5)), gap = L.small * 1.1, LL = L.big * 1.7 * lp, th = Math.max(1.3, L.small * 0.055);
      var dd = L.small * 0.17 * outBack(prog(t, EV.meuble + 0.38, EV.meuble + 0.6));
      x.fillStyle = textGrad(x, L.my - 3, L.my + 3);
      [-1, 1].forEach(function (sg) {
        var x0 = L.cx + sg * (sp.total / 2 + gap), x1 = x0 + sg * LL;
        if (LL > 0) x.fillRect(Math.min(x0, x1), L.my - th / 2, Math.abs(x1 - x0), th);
        if (dd > 0) { x.beginPath(); x.moveTo(x1 + sg * dd * 1.2, L.my); x.lineTo(x1, L.my - dd); x.lineTo(x1 - sg * dd * 1.2, L.my); x.lineTo(x1, L.my + dd); x.closePath(); x.fill(); }
      });
      x.globalAlpha = 1;
    }
    if (t < EV.letters) return;
    var ch = LETTERS.map(function (l) { return l.g; }), s2 = spaced(ch, lerp(0.72, 0.36, out3(prog(t, EV.letters, EV.letters + 1))) * L.big, L.big);
    var grad = textGrad(x, L.kb - L.cap * 1.05, L.kb + L.big * 0.05);
    px = L.cx - s2.total / 2;
    LETTERS.forEach(function (Lt, n) {
      var a = prog(t, Lt.t, Lt.t + 0.35);
      boxes.push({ g: Lt.g, x: px, w: s2.w[n] });
      if (a > 0 && na > 0) {
        var A = out2(a) * na, by = L.kb + (1 - out3(a)) * L.big * 0.42, m = 1 - a;
        if (m > 0.02) { var sg = softGlyph(Lt.g, L); x.globalAlpha = A * m; x.drawImage(sg.c, 0, 0, sg.w, sg.h, px + sg.ox, by + sg.oy, sg.dw, sg.dh); }
        if (m < 0.98) { x.globalAlpha = A * (1 - m * m); x.fillStyle = grad; x.beginPath(); glyph(x, Lt.g, px, by, L.big); x.fill(); }
        x.globalAlpha = 1;
      }
      px += s2.w[n] + (s2.gaps[n] || 0);
    });
  }
  function sweep(x, L, t, t0, dur, amp, width, b) {
    var q = prog(t, t0, t0 + dur); if (q <= 0 || q >= 1 || b.x1 <= b.x0 || b.y1 <= b.y0) return;
    var w = L.w, c = (lerp(-0.2, 1.2, io2(q)) + 0.25) / 1.5, wv = width / 1.5;
    var ax = -0.25 * w, ay = -0.105 * w, dx = 1.5 * w, dy = 0.63 * w;
    var p0x = ax + dx * (c - wv), p0y = ay + dy * (c - wv), p1x = ax + dx * (c + wv), p1y = ay + dy * (c + wv);
    var g = x.createLinearGradient(p0x, p0y, p1x, p1y), col = 'rgba(255,251,232,';
    g.addColorStop(0, col + '0)'); g.addColorStop(0.325, col + amp * 0.45 + ')'); g.addColorStop(0.5, col + amp + ')'); g.addColorStop(0.675, col + amp * 0.45 + ')'); g.addColorStop(1, col + '0)');
    var M = 2 * (L.w + L.h) / Math.hypot(dx, dy), nx = -dy * M, ny = dx * M;
    x.save(); x.beginPath(); x.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); x.clip();
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = g;
    x.beginPath(); x.moveTo(p0x + nx, p0y + ny); x.lineTo(p1x + nx, p1y + ny); x.lineTo(p1x - nx, p1y - ny); x.lineTo(p0x - nx, p0y - ny); x.closePath(); x.fill();
    x.restore();
  }

  function star(x, r, k, col) {
    x.fillStyle = col; x.beginPath();
    for (var n = 0; n < 8; n++) { var rr = (n % 2 ? r * 0.12 : (n % 4 ? r * 0.55 : r)) * k, an = n / 8 * Math.PI * 2; x.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    x.closePath(); x.fill();
  }
  function sparkle(x, px, py, r, a, rot) {
    if (a <= 0.01 || r <= 0.5) return;
    x.save(); x.translate(px, py); x.rotate(rot || 0); x.globalAlpha = clamp(a);
    var g = x.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
    g.addColorStop(0, 'rgba(255,250,232,0.9)'); g.addColorStop(0.3, 'rgba(222,168,52,0.32)'); g.addColorStop(1, 'rgba(214,158,44,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * 1.5, 0, 7); x.fill();
    star(x, r, 1, '#B98418'); star(x, r, 0.5, '#FFF8E4');
    x.restore();
  }

  var GS = 0.5;
  function sized(c, w, h) { if (!c) c = D.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; }
  var SCR = {};
  function scratch(key, w, h) { return (SCR[key] = sized(SCR[key], w, h)); }
  function blurred(src, sw, sh, maxW, maxH, sigma, key, darken) {
    var n = Math.max(1, sigma / 0.55), k = Math.floor(Math.log(n) / Math.LN2), f = n / Math.pow(2, k), lv = [], x, j, c;
    var w = Math.max(1, Math.round(sw / f)), h = Math.max(1, Math.round(sh / f));
    for (j = 0; j <= k; j++) {
      if (j) { w = Math.max(1, Math.round(w / 2)); h = Math.max(1, Math.round(h / 2)); }
      var d = f * Math.pow(2, j);
      c = scratch(key + j, Math.ceil(maxW / d) + 3, Math.ceil(maxH / d) + 3); x = c.getContext('2d');
      x.clearRect(0, 0, w + 2, h + 2);
      if (j) x.drawImage(lv[j - 1].c, 0, 0, lv[j - 1].w, lv[j - 1].h, 0, 0, w, h); else x.drawImage(src, 0, 0, sw, sh, 0, 0, w, h);
      lv.push({ c: c, w: w, h: h });
    }
    for (j = k - 1; j >= 0; j--) {
      var up = lv[j + 1], to = lv[j]; x = to.c.getContext('2d');
      x.clearRect(0, 0, to.w + 2, to.h + 2); x.drawImage(up.c, 0, 0, up.w, up.h, 0, 0, to.w, to.h);
    }
    if (darken) { x = lv[0].c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(0,0,0,' + darken + ')'; x.fillRect(0, 0, lv[0].w, lv[0].h); x.globalCompositeOperation = 'source-over'; }
    return lv[0];
  }
  var groundKey = '';
  function drawGround(L) {
    var key = L.w + 'x' + L.h + '@' + dpr; if (key === groundKey) return; groundKey = key;
    var px = function (v) { return Math.round(v * 100) / 100 + 'px'; }, R = Math.max(L.w, L.h) * 0.8, r = L.half * 2.2, ws = warmEl.style;
    bgEl.style.background = 'radial-gradient(circle ' + px(R) + ' at ' + px(L.cx) + ' ' + px(L.cy) + ',#FFFDF8 0px,rgba(252,248,240,0.85) ' + px(0.42 * R) + ',rgba(241,233,218,0) ' + px(R) + '),#F1E9DA';
    ws.left = px(L.cx - r); ws.top = px(L.cy - r); ws.width = ws.height = px(2 * r);
    var cw = Math.round(L.w * dpr), ch = Math.round(L.h * dpr), x = sized(latCv, cw, ch).getContext('2d'), g;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cw, ch); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    var step = L.half * 0.62, ext = Math.max(L.w, L.h) * 1.5;
    x.save(); x.translate(L.cx, L.cy); x.rotate(Math.PI / 4); x.strokeStyle = 'rgb(176,132,48)'; x.lineWidth = 1; x.beginPath();
    for (var k = -Math.ceil(ext / step); k <= Math.ceil(ext / step); k++) { var o = (k + 0.5) * step; x.moveTo(o, -ext); x.lineTo(o, ext); x.moveTo(-ext, o); x.lineTo(ext, o); }
    x.stroke(); x.restore();
    g = x.createRadialGradient(L.cx, L.cy, L.half * 0.9, L.cx, L.cy, L.half * 2.2);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, L.w, L.h); x.globalCompositeOperation = 'source-over';
  }
  var MOTE = {};
  function mote(near) {
    var key = near ? 'n' : 'f'; if (MOTE[key]) return MOTE[key];
    var c = D.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(190,140,44,' + (near ? 0.22 : 0.9) * 0.6 + ')'); g.addColorStop(near ? 0.7 : 0.4, 'rgba(205,160,70,0.12)'); g.addColorStop(1, 'rgba(205,160,70,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (MOTE[key] = c);
  }
  function roundRect(x, X, Y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    x.beginPath(); x.moveTo(X + r, Y); x.lineTo(X + w - r, Y); x.arcTo(X + w, Y, X + w, Y + r, r); x.lineTo(X + w, Y + h - r); x.arcTo(X + w, Y + h, X + w - r, Y + h, r);
    x.lineTo(X + r, Y + h); x.arcTo(X, Y + h, X, Y + h - r, r); x.lineTo(X, Y + r); x.arcTo(X, Y, X + r, Y, r); x.closePath();
  }

  var warmAt = function (t) { var a = t - EV.hit; return 0.05 + 0.08 * io2(prog(t, 0.1, EV.hit)) + (a >= 0 ? 0.14 * Math.exp(-a * 2.6) + 0.04 + 0.02 * Math.sin(a * 2.2) : 0); };
  var latticeAt = function (t) { return 0.08 * io2(prog(t, EV.hit + 0.1, EV.hit + 1.3)); };
  function goldBox(L, t, F, m) {
    var hx = Math.max(1.16 * L.half, 4.5 * L.big), c = cam(t);
    var a = fly(F, L.w / 2 + (L.cx - hx - L.w / 2) * c, L.h / 2 + (L.cy - 1.16 * L.half - L.h / 2) * c);
    var b = fly(F, L.w / 2 + (L.cx + hx - L.w / 2) * c, L.h / 2 + (L.kb + 0.6 * L.big - L.h / 2) * c);
    return { x0: Math.max(0, a[0] - m), y0: Math.max(0, a[1] - m), x1: Math.min(L.w, b[0] + m), y1: Math.min(L.h, b[1] + m) };
  }
  function draw(L, t, F) {
    var x = ctx, g = gctx, u = L.unit, s = dpr * GS;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.lineCap = 'butt'; x.lineJoin = 'miter';
    x.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, glowCv.width, glowCv.height);
    if (t >= EV.land[1] + 0.2) return;
    var age = t - EV.hit, bgA = groundA(t), c = cam(t);
    var sf = F.fade * (1 - clamp(F.lu * 2.5));
    var nameA = 1 - clamp(F.lu / 0.45);

    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.save(); flightT(x, F); camT(x, L, t);
    x.save(); logoT(x, L, t); drawRings(x, t, F.mix); var penTips = drawMonogram(x, t, F.mix); x.restore();
    drawName(x, L, t, nameA);
    x.restore();
    var gb = goldBox(L, t, F, 0);
    sweep(x, L, t, EV.hit - 0.02, 0.6, 0.95, 0.12, gb);
    sweep(x, L, t, EV.shine, 0.6, 0.75, 0.1, gb);

    g.setTransform(s, 0, 0, s, 0, 0);
    if (bgA > 0) {
      var boost = 1 + 0.6 * env(t, EV.hit, 1.5), ds = (L.wide ? L.h : L.w) / 1080, H2 = L.h + 80;
      DUST.forEach(function (d) {
        if (t < d.t0) return;
        var a = out2(clamp((t - d.t0) / 0.8)) * (0.45 + 0.4 * Math.sin(t * d.tw + d.ph)) * (0.25 + 0.55 * (1 - d.z * 0.6)) * boost * bgA;
        if (a <= 0.003) return;
        var mx = d.x * L.w + Math.sin(t * 0.35 + d.ph) * 25 * ds * (0.3 + d.z), my = (((d.y * H2 - t * d.v * ds) % H2) + H2) % H2 - 40, r = d.s * ds * 2.2;
        g.globalAlpha = Math.min(1, a); g.drawImage(mote(d.z > 0.7), mx - r, my - r, 2 * r, 2 * r);
      });
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'multiply';
    var eK = env(t, EV.kLink, 4.5), eY = env(t, EV.yLink, 4.5);
    if (eK > 0.01 || eY > 0.01) {
      var pool = function (p, r, a) {
        if (a <= 0.005) return;
        var pg = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
        pg.addColorStop(0, 'rgba(226,176,70,' + a + ')'); pg.addColorStop(0.55, 'rgba(232,190,96,' + a * 0.45 + ')'); pg.addColorStop(1, 'rgba(232,190,96,0)');
        g.fillStyle = pg; g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
      };
      if (eK > 0.01) pool(toScreen(L, t, F, K_C[0], K_C[1]), L.half * 0.8, 0.9 * eK * sf);
      if (eY > 0.01) pool(toScreen(L, t, F, Y_C[0], Y_C[1]), L.half * 0.8, 0.9 * eY * sf);
      boxes.forEach(function (b) {
        var e = b.g === 'K' ? eK : b.g === 'Y' ? eY : 0;
        if (e > 0.01) pool(fly(F, L.w / 2 + (b.x + b.w / 2 - L.w / 2) * c, L.h / 2 + (L.kb - L.cap * 0.5 - L.h / 2) * c), L.big * 1.2, 0.8 * e * nameA);
      });
    }
    var drawing = prog(t, 0.2, 0.3) * (1 - prog(t, EV.yFill[1], EV.hit));
    var glowAmt = clamp(0.3 + 0.25 * drawing + (age >= 0 ? 0.75 * Math.exp(-age * 3.5) + 0.06 * Math.sin(age * 2.2) : 0) + 0.25 * env(t, EV.meet, 6));
    var gk = Math.pow(1 - F.lu, 2) * F.fade;
    if (gk > 0.02) {
      var bb = goldBox(L, t, F, 4.8 * L.blur + 2);
      var X0 = Math.max(0, Math.floor(bb.x0 * dpr)), Y0 = Math.max(0, Math.floor(bb.y0 * dpr));
      var bw = Math.min(cv.width, Math.ceil(bb.x1 * dpr)) - X0, bh = Math.min(cv.height, Math.ceil(bb.y1 * dpr)) - Y0;
      if (bw > 4 && bh > 4) {
        var mw = glowCv.width + 2, mh = glowCv.height + 2, hw = Math.round(bw * GS), hh = Math.round(bh * GS);
        var hc = scratch('h', mw + 3, mh + 3), hx = hc.getContext('2d');
        hx.clearRect(0, 0, hw + 2, hh + 2); hx.drawImage(cv, X0, Y0, bw, bh, 0, 0, hw, hh);
        g.setTransform(1, 0, 0, 1, 0, 0);
        var sh = blurred(hc, hw, hh, mw, mh, L.blur * 0.45 * s, 's', 0.5);
        g.globalAlpha = 0.26 * gk; g.drawImage(sh.c, 0, 0, sh.w, sh.h, X0 * GS, Y0 * GS + 7 * u * s * F.f, bw * GS, bh * GS);
        var au = blurred(hc, hw, hh, mw, mh, L.blur * 1.6 * s, 'a');
        g.globalAlpha = glowAmt * 0.5 * gk; g.drawImage(au.c, 0, 0, au.w, au.h, X0 * GS, Y0 * GS, bw * GS, bh * GS);
      }
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (F.tileA > 0) {
      x.save(); roundRect(x, F.x - F.tileS / 2, F.y - F.tileS / 2, F.tileS, F.tileS, F.tileR); x.clip();
      x.globalCompositeOperation = 'destination-over'; x.fillStyle = F.tile; x.beginPath(); x.arc(F.x, F.y, F.tileS * 0.72 * F.tileA, 0, 7); x.fill();
      x.restore();
    }
    if (eK > 0.01 || eY > 0.01) {
      x.save(); x.globalCompositeOperation = 'screen'; x.fillStyle = '#DCA83C';
      flightT(x, F); camT(x, L, t);
      x.save(); logoT(x, L, t);
      if (eK > 0.01) { x.save(); x.clip(REG_K, 'evenodd'); x.globalAlpha = eK * 0.8; x.fill(SHAPE); x.restore(); }
      if (eY > 0.01) { x.save(); var sw = ySway(t); x.translate(YPIVOT[0], YPIVOT[1]); x.rotate(sw); x.translate(-YPIVOT[0], -YPIVOT[1]); x.clip(REG_Y); x.globalAlpha = eY * 0.8; x.fill(SHAPE); x.restore(); }
      x.restore();
      boxes.forEach(function (b) { var e = b.g === 'K' ? eK : b.g === 'Y' ? eY : 0; if (e > 0.01 && nameA > 0) { x.globalAlpha = e * nameA; x.beginPath(); glyph(x, b.g, b.x, L.kb, L.big); x.fill(); } });
      x.restore();
    }

    if (sf > 0.01) {
      ringTips(t).forEach(function (p) { var q = toScreen(L, t, F, p[0], p[1]); sparkle(x, q[0], q[1], 22 * u, 0.95 * sf, t * 3); });
      penTips.forEach(function (p, n) { var q = toScreen(L, t, F, p[0], p[1]); sparkle(x, q[0], q[1], 13 * u, 0.8 * sf, t * 4 + n); });
      NOTES.forEach(function (nt, n) {
        var a = t - nt; if (a < 0 || a > 0.3 || !penTips.length) return;
        var p = penTips[n % penTips.length], q = toScreen(L, t, F, p[0], p[1]);
        sparkle(x, q[0], q[1], (34 * Math.sin(Math.PI * Math.min(1, a / 0.3 + 0.15)) + 6) * u, (1 - a / 0.3) * sf, a * 7);
      });
    }
    var em = env(t, EV.meet, 7);
    if (em > 0.01) {
      var b = toScreen(L, t, F, OX, OY + 152.1), mg = x.createRadialGradient(b[0], b[1], 0, b[0], b[1], L.half * 0.7);
      mg.addColorStop(0, 'rgba(214,160,46,' + 0.6 * em + ')'); mg.addColorStop(0.5, 'rgba(226,180,80,' + 0.22 * em + ')'); mg.addColorStop(1, 'rgba(226,180,80,0)');
      x.fillStyle = mg; x.beginPath(); x.arc(b[0], b[1], L.half * 0.7, 0, 7); x.fill();
      sparkle(x, b[0], b[1], 60 * u * (0.5 + em), em, 0.3);
      var as = (t - EV.meet) * 1.6;
      SPRAY.forEach(function (sp) {
        if (as > sp.life) return;
        var q = as / sp.life, d = sp.v * u * (1 - Math.pow(1 - q, 2));
        x.fillStyle = 'rgba(184,128,24,' + (1 - q) + ')'; x.beginPath(); x.arc(b[0] + Math.cos(sp.a) * d, b[1] + Math.sin(sp.a) * d, sp.s * u, 0, 7); x.fill();
      });
    }
    if (age >= 0 && age < 1.6) {
      [[0, 4], [0.09, 2.5]].forEach(function (wv) {
        var q = prog(age, wv[0], wv[0] + 0.8); if (q <= 0 || q >= 1) return;
        var k = lerp(1, 2.5, out3(q));
        x.save(); x.translate(L.w / 2, L.h / 2); x.scale(c, c); x.translate(-L.w / 2, -L.h / 2);
        x.translate(L.cx, L.cy); x.scale(L.sc * k, L.sc * k); x.translate(-OX, -OY);
        x.beginPath(); tracePart(x, RINGS[0].P, 0, RINGS[0].P.len); x.closePath();
        x.strokeStyle = 'rgba(190,138,36,' + 0.75 * Math.pow(1 - q, 1.4) + ')'; x.lineWidth = (wv[1] * (1 - q) + 0.6) / (L.sc * k); x.stroke();
        x.restore();
      });
      var ab = age * 1.6;
      x.lineCap = 'round';
      BURST.forEach(function (bs) {
        if (ab > bs.life) return;
        var q = ab / bs.life, co = Math.cos(bs.a), si = Math.sin(bs.a), r0 = L.half * 0.98 / (Math.abs(co) + Math.abs(si));
        var dist = function (q2) { return (bs.v * u / bs.drag) * (1 - Math.exp(-bs.drag * q2)); }, d1 = dist(ab), d0 = dist(Math.max(0, ab - 0.05)), gy = 60 * u * ab * ab;
        x.strokeStyle = 'rgba(' + ((196 - 20 * q) | 0) + ',' + ((140 - 10 * q) | 0) + ',30,' + (1 - q) * 0.9 + ')'; x.lineWidth = bs.s * u * (1 - q * 0.5);
        x.beginPath(); x.moveTo(L.cx + co * (r0 + d0), L.cy + si * (r0 + d0) + gy); x.lineTo(L.cx + co * (r0 + d1), L.cy + si * (r0 + d1) + gy); x.stroke();
      });
      var ef = env(t, EV.hit, 3.5);
      if (ef > 0.01) {
        var len = L.w * (0.35 + 0.6 * (1 - ef)), hh2 = 1.4 * u, fg = x.createLinearGradient(L.cx - len, 0, L.cx + len, 0);
        fg.addColorStop(0, 'rgba(214,160,46,0)'); fg.addColorStop(0.5, 'rgba(196,142,38,' + 0.55 * ef + ')'); fg.addColorStop(1, 'rgba(214,160,46,0)');
        x.fillStyle = fg; x.fillRect(L.cx - len, L.cy - hh2, len * 2, hh2 * 2);
        var f2 = x.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, L.half * 0.8);
        f2.addColorStop(0, 'rgba(232,190,96,' + 0.3 * ef + ')'); f2.addColorStop(1, 'rgba(232,190,96,0)');
        x.save(); x.translate(L.cx, L.cy); x.scale(2.6, 0.22); x.translate(-L.cx, -L.cy); x.fillStyle = f2; x.fillRect(L.cx - L.half, L.cy - L.half, L.half * 2, L.half * 2); x.restore();
      }
    }
    TWINK.forEach(function (tw) {
      var a = t - tw.t; if (a < 0 || a > 0.5 || sf <= 0.01) return;
      var P = CONT[tw.c], p = pointAt(P, tw.f * P.len), q = toScreen(L, t, F, p[0], p[1]), e = Math.sin(Math.PI * (a / 0.5));
      sparkle(x, q[0], q[1], 26 * u * tw.s * e, e * sf, a * 2);
    });
    LETTERS.forEach(function (Lt, n) {
      var a = t - Lt.t; if (a < 0.03 || a > 0.35 || !boxes[n] || sf <= 0.01) return;
      var bx = boxes[n], e = Math.sin(Math.PI * ((a - 0.03) / 0.32));
      var gp = fly(F, L.w / 2 + (bx.x + bx.w * 0.7 - L.w / 2) * c, L.h / 2 + (L.kb - L.cap * 0.95 - L.h / 2) * c);
      sparkle(x, gp[0], gp[1], (Lt.soft ? 9 : 16) * u * e, e * 0.9 * sf, a * 4);
    });
    var fl = env(t, EV.hit, 9);
    if (fl > 0.01) {
      var R = L.half * 2.4, hg = x.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, R);
      hg.addColorStop(0, 'rgba(255,255,255,' + 0.85 * fl + ')'); hg.addColorStop(0.35, 'rgba(255,252,240,' + 0.35 * fl + ')'); hg.addColorStop(1, 'rgba(255,252,240,0)');
      x.globalCompositeOperation = 'screen'; x.fillStyle = hg; x.beginPath(); x.arc(L.cx, L.cy, R, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
    }
  }

  var ov, cv, ctx, glowCv, gctx, groundEl, bgEl, warmEl, latCv, skipBtn, logoReal = null, brandReal = null, reveals = [], clipR = [];
  var started = false, done = false, t0 = null, skipped = false, lastT = 0, dpr = 1;
  function el(tag, cls) { var e = D.createElement(tag); if (cls) e.className = cls; return e; }
  function splitWords(h) {
    var out = [];
    [].slice.call(h.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) { out.push(n.cloneNode(true)); return; }
      n.textContent.split(/(\s+)/).forEach(function (s) {
        if (!s) return;
        if (/^\s+$/.test(s)) { out.push(D.createTextNode(s)); return; }
        var o = el('span', 'lk-w'), w = el('span'); w.textContent = s; o.appendChild(w); out.push(o);
      });
    });
    h.textContent = ''; out.forEach(function (n) { h.appendChild(n); });
  }
  function resize() {
    var w = W.innerWidth, h = W.innerHeight;
    dpr = Math.max(1, Math.min(2, W.devicePixelRatio || 1, Math.sqrt(4e6 / Math.max(1, w * h))));
    sized(cv, Math.round(w * dpr), Math.round(h * dpr));
    sized(glowCv, Math.max(1, Math.round(w * dpr * GS)), Math.max(1, Math.round(h * dpr * GS)));
    drawGround(layout());
  }
  function onResize() { resize(); if (!done) frame(lastT); }
  function build() {
    ov = el('div'); ov.id = 'lk-intro'; ov.setAttribute('aria-hidden', 'true');
    groundEl = el('div', 'lk-ground'); bgEl = el('div', 'lk-bg'); warmEl = el('div', 'lk-warm'); latCv = el('canvas');
    groundEl.appendChild(bgEl); groundEl.appendChild(warmEl); groundEl.appendChild(latCv); ov.appendChild(groundEl);
    glowCv = el('canvas'); ov.appendChild(glowCv); gctx = glowCv.getContext('2d');
    cv = el('canvas'); ov.appendChild(cv); ctx = cv.getContext('2d');
    if (!capture && CFG.skip) { skipBtn = el('button', 'lk-skip'); skipBtn.type = 'button'; skipBtn.textContent = CFG.skip; skipBtn.addEventListener('click', skip); ov.appendChild(skipBtn); }
    logoReal = D.querySelector('[data-intro="logo"]');
    brandReal = D.querySelector('[data-intro="brand"]');
    reveals = [].slice.call(D.querySelectorAll('[data-intro-reveal]'));
    reveals.forEach(function (r) { if (r.getAttribute('data-intro-reveal') === 'words') splitWords(r); });
    clipR = reveals.map(function (r) { return r.getAttribute('data-intro-reveal') === 'clip' ? (getComputedStyle(r).borderTopLeftRadius || '0px') : ''; });
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
    W.scrollTo(0, 0);
    D.body.appendChild(ov);
    resize(); W.addEventListener('resize', onResize);
    frame(0);
    root.classList.add('lk-intro-ready');
  }
  function revealStep() { return reveals.length ? Math.min(0.06, 0.8 / reveals.length) : 0; }
  function endT() { return Math.max(EV.end, EV.reveal + Math.max(0, reveals.length - 1) * revealStep() + 1.15); }
  function frame(t) {
    lastT = t;
    var L = layout();
    if (cv.width !== Math.round(L.w * dpr) || cv.height !== Math.round(L.h * dpr)) resize();
    var F = flight(L, t);
    draw(L, t, F);
    cv.style.opacity = F.fade * (1 - prog(t, EV.land[1], EV.land[1] + 0.2));
    groundEl.style.opacity = groundA(t);
    warmEl.style.opacity = warmAt(t);
    latCv.style.opacity = latticeAt(t);
    ov.style.pointerEvents = t >= EV.land[1] ? 'none' : '';
    if (skipBtn) { skipBtn.style.opacity = 1 - prog(t, EV.land[0] - 0.3, EV.land[0]); skipBtn.style.visibility = t >= EV.land[0] ? 'hidden' : ''; }
    if (logoReal) logoReal.style.opacity = F.target || t < EV.land[0] ? (t >= EV.land[1] ? 1 : 0) : prog(t, EV.land[1] - 0.3, EV.land[1] + 0.1);
    if (brandReal) brandReal.style.opacity = io2(prog(t, EV.land[1] - 0.05, EV.land[1] + 0.3));
    var step = revealStep();
    reveals.forEach(function (r, n) {
      var d = EV.reveal + n * step, v = out3(prog(t, d, d + 0.7)), kind = r.getAttribute('data-intro-reveal');
      if (kind === 'clip') {
        r.style.opacity = v > 0 ? 1 : 0;
        r.style.clipPath = 'inset(0 0 ' + (100 * (1 - io3(prog(t, d, d + 0.9)))) + '% 0 round ' + clipR[n] + ')';
        var im = r.querySelector('img'); if (im) im.style.transform = 'scale(' + lerp(1.08, 1, out3(prog(t, d, d + 1.1))) + ')';
      } else if (kind === 'words') {
        r.style.opacity = v > 0 ? 1 : 0;
        [].forEach.call(r.querySelectorAll('.lk-w > span'), function (wd, j) { var wv = out3(prog(t, d + j * 0.06, d + j * 0.06 + 0.7)); wd.style.transform = 'translateY(' + (110 * (1 - wv)) + '%)'; });
      } else { r.style.opacity = v; r.style.transform = 'translateY(' + (18 * (1 - v)) + 'px)'; }
    });
    if (t >= endT() && !capture) finish();
  }
  function finish() {
    if (done) return; done = true;
    try { sessionStorage.setItem('lkIntroSeen', '1'); } catch (e) {}
    reveals.forEach(function (r) {
      ['opacity', 'transform', 'clip-path'].forEach(function (p) { r.style.removeProperty(p); });
      var im = r.querySelector('img'); if (im) im.style.removeProperty('transform');
      [].forEach.call(r.querySelectorAll('.lk-w > span'), function (wd) { wd.style.removeProperty('transform'); });
    });
    [logoReal, brandReal].forEach(function (e) { if (e) e.style.removeProperty('opacity'); });
    W.removeEventListener('resize', onResize);
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    [cv, glowCv, latCv].forEach(function (c) { if (c) c.width = c.height = 0; });
    SCR = {}; SOFT = {};
    root.classList.remove('lk-intro-on', 'lk-intro-ready');
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'auto'; } catch (e) {}
  }
  function fail(e) { try { console.warn('[lekoyo-intro]', e); } catch (e2) {} finish(); }
  function skip() {
    skipped = true; var now = performance.now() / 1000;
    if (t0 !== null && now - t0 < EV.land[0]) t0 = now - EV.land[0];
  }
  function loop(now) {
    if (done) return;
    if (t0 === null) t0 = now / 1000 - (skipped ? EV.land[0] : 0);
    try { frame(now / 1000 - t0); } catch (e) { fail(e); return; }
    requestAnimationFrame(loop);
  }
  function start() {
    if (started) return; started = true;
    try { build(); } catch (e) { fail(e); return; }
    if (capture) {
      W.lekoyoIntro = { duration: endT(), timeline: EV, setT: function (t) { frame(t); return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); } };
      return;
    }
    requestAnimationFrame(loop);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
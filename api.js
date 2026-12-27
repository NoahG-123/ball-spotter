/* api.js: FAKE VERSION with made-up data. Replace only this file to connect real storage.
 *
 * Every function returns a Promise. On failure, reject with an Error that has a `code`:
 *   BAD_CODE       login only: unknown or disabled code
 *   OFFLINE        no connection: the app keeps the answer and sends it later
 *   SESSION_ENDED  the code no longer works: the app shows "Session ended"
 *   REJECTED       submit only: the server will never take this answer, so stop retrying
 *
 * This file plays the part of the server, so it knows the answers to its own drawn pictures.
 * The real api.js must only pass requests on: no answers, no codes, no secret keys, no hint of a check.
 */
(() => {
  const W = 1920, H = 1080, STORE = 'ballspotter.fakeserver.v2';
  const wait = (v, ms = 120) => new Promise((r) => setTimeout(() => r(v), ms));
  const fail = (code) => Object.assign(new Error(code), { code });
  const online = () => { if (navigator.onLine === false) throw fail('OFFLINE'); };
  const id = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ---------- drawn placeholder pictures: cut-paper versions of real match moments ----------
     P: the near team, traced as stick figures. One player = head, neck, hip, then elbow + hand (left, right),
     knee + ankle (left, right), then the way they face (b back, f front, l, r) and * for the libero.
     F: the far team as x, floor y, height and pose (0 ready, 1 low, 2 block, 3 hit, 4 standing). */
  const SHOTS = [
    { ball: [1614, 196, 82], P: ['1668 378 1655 452 1692 625 1530 425 1487 325 1762 385 1815 340 1668 800 1698 980 1742 790 1788 980 b', '987 540 982 572 978 648 962 608 972 645 998 608 996 645 968 684 967 722 988 686 992 725 r', '1090 525 1090 558 1090 642 1054 595 1037 638 1126 595 1138 640 1070 688 1067 740 1110 688 1110 740 b', '1140 522 1140 550 1142 622 1114 526 1134 512 1172 522 1148 512 1138 655 1142 684 1150 655 1152 682 b', '1160 532 1165 560 1172 625 1143 592 1153 620 1195 588 1192 618 1163 658 1158 690 1188 658 1197 690 l', '1222 536 1222 562 1225 632 1188 530 1212 520 1254 532 1230 520 1212 658 1212 686 1237 658 1240 686 b'],
      F: [[672, 652, 118, 0], [775, 674, 142, 0], [832, 666, 134, 0], [888, 636, 104, 4], [1010, 634, 104, 0], [1290, 640, 110, 0]] },
    { ball: [961, 434, 19], P: ['565 602 556 634 540 702 524 662 545 694 592 668 626 690 502 728 480 768 598 736 592 785 r*', '830 594 830 626 826 706 794 662 806 712 864 662 846 714 772 755 742 816 890 755 910 826 b', '824 560 822 586 826 650 800 608 804 634 850 606 846 636 812 690 808 726 842 690 844 726 b', '945 496 947 520 956 568 932 480 933 448 960 482 961 450 944 606 943 648 988 600 1026 618 b', '1122 560 1131 582 1138 630 1108 600 1096 606 1152 604 1142 624 1114 652 1120 682 1142 656 1140 686 l', '1296 562 1306 592 1318 674 1272 636 1256 676 1344 632 1346 668 1276 714 1318 768 1336 726 1362 782 l'],
      F: [[693, 662, 150, 0], [880, 662, 126, 0], [1001, 652, 150, 2], [1046, 654, 122, 0, 1], [1258, 646, 122, 0], [780, 638, 108, 0]] },
    { ball: [1279, 391, 33, 8], P: ['508 534 503 565 495 632 488 602 520 610 520 598 542 606 480 668 466 704 512 668 530 698 r', '916 530 904 556 888 618 882 588 898 606 920 586 914 608 870 648 854 682 896 652 900 688 r', '963 546 966 576 974 642 936 608 940 638 994 606 998 636 966 684 978 726 990 680 992 712 b*', '1033 546 1034 580 1040 672 998 624 994 662 1072 620 1074 658 1014 708 1010 768 1074 708 1092 768 b', '1095 558 1104 582 1104 642 1080 606 1078 632 1128 606 1124 634 1084 666 1104 698 1114 670 1114 696 b', '1332 441 1346 466 1370 534 1330 500 1304 516 1340 424 1322 390 1344 578 1328 630 1402 582 1426 626 l'],
      F: [[725, 658, 114, 0], [842, 640, 98, 1], [926, 634, 98, 0], [1096, 618, 140, 2], [1187, 622, 148, 2], [1240, 640, 110, 1, 1]] },
    { ball: null, P: ['676 528 672 560 673 632 656 594 662 622 688 594 690 618 678 662 664 696 688 664 680 692 r', '914 538 918 562 924 626 896 592 900 620 942 592 940 620 922 658 920 688 938 658 930 688 b', '937 536 930 566 926 642 899 594 894 632 958 594 958 630 912 684 910 730 942 684 936 730 b*', '1072 552 1072 576 1078 642 1054 606 1056 632 1100 606 1096 632 1072 668 1068 694 1090 670 1090 702 b', '1048 526 1048 560 1038 662 1014 604 1010 642 1084 602 1086 642 1020 700 1010 758 1054 702 1050 766 b', '1235 531 1235 560 1232 628 1220 592 1210 612 1252 594 1242 616 1222 656 1216 688 1236 656 1236 692 l'],
      F: [[767, 646, 120, 0], [838, 676, 128, 1], [972, 638, 108, 0], [1130, 660, 116, 1], [1290, 662, 134, 0], [884, 636, 104, 4]] },
    { ball: [752, 664, 32], P: ['517 563 505 592 494 674 488 630 526 646 526 632 562 644 516 712 503 762 540 704 556 768 r', '670 526 660 552 652 628 638 588 628 612 684 586 688 612 642 662 636 704 660 664 654 698 r', '697 632 692 666 704 764 666 710 700 736 734 694 760 724 672 782 660 796 752 792 716 814 b', '945 573 950 600 956 642 926 624 938 638 976 622 970 640 930 658 917 686 986 658 1000 684 f', '1030 548 1044 580 1042 662 1016 618 1002 642 1074 616 1072 652 1008 702 1014 770 1062 702 1072 768 l*', '1460 537 1476 572 1480 684 1438 622 1396 650 1528 622 1552 662 1470 738 1440 796 1502 742 1514 824 l'],
      F: [[815, 676, 148, 0], [856, 652, 118, 0], [928, 640, 118, 0], [1046, 644, 126, 0], [1104, 642, 116, 0], [748, 638, 106, 0, 1]] },
    { ball: [1127, 73, 38], P: ['138 531 112 566 84 652 88 612 112 654 126 610 118 656 74 704 50 760 90 706 76 772 r', '545 530 536 562 526 636 518 598 548 616 562 594 580 614 522 672 480 702 538 676 520 716 r', '785 566 780 602 766 696 744 652 752 692 818 644 836 690 742 756 690 816 810 748 796 824 r', '1028 553 1020 582 1022 638 988 592 964 606 1048 598 1070 624 1022 664 1010 692 1040 660 1032 688 f', '1168 556 1172 590 1166 672 1132 620 1092 594 1210 602 1194 562 1136 706 1130 766 1202 706 1240 756 l*', '1388 578 1406 608 1426 692 1384 652 1370 686 1442 652 1436 690 1386 728 1418 796 1444 746 1466 786 l'],
      F: [[627, 676, 152, 0], [708, 640, 110, 0], [748, 670, 146, 0], [905, 672, 148, 0], [1080, 640, 110, 0, 1], [1256, 640, 112, 0]] },
    { ball: [798, 433, 20], P: ['775 468 777 492 780 548 764 460 767 430 794 462 790 436 770 584 768 626 790 584 790 626 b', '868 490 870 512 870 562 848 482 840 452 874 474 864 448 862 600 866 640 880 600 880 640 b', '662 606 657 636 654 702 628 668 626 694 690 664 692 692 606 722 572 762 716 730 740 766 b*', '783 566 783 600 784 698 746 650 742 692 826 648 832 692 728 742 718 812 838 742 850 810 b', '1160 543 1166 566 1174 636 1152 602 1150 632 1190 600 1192 626 1164 666 1144 688 1184 668 1172 692 l', '1172 578 1190 606 1206 682 1164 646 1152 672 1236 642 1234 676 1170 716 1184 766 1228 710 1246 752 l'],
      F: [[712, 662, 130, 1], [906, 640, 112, 0], [952, 652, 122, 0, 1], [1262, 652, 124, 0], [824, 618, 124, 3], [1050, 636, 106, 0]] },
    { ball: [1070, 335, 19], extra: [1568, 377, 16], P: ['620 596 607 626 590 688 588 654 616 686 642 656 674 690 560 716 536 752 634 722 650 764 r*', '922 556 926 582 930 642 906 612 912 634 948 608 942 632 922 668 934 688 940 666 944 688 r', '876 550 873 584 870 682 842 622 844 662 906 618 910 658 824 732 798 802 918 732 934 802 b', '1035 561 1038 586 1045 630 1012 608 1022 628 1068 606 1072 626 1014 648 997 686 1078 644 1102 676 b', '1192 556 1200 580 1208 630 1172 598 1180 620 1228 602 1226 624 1180 648 1174 686 1246 648 1270 682 b', '1302 567 1316 596 1328 682 1294 640 1302 672 1352 636 1350 668 1284 712 1252 752 1370 708 1392 758 b'],
      F: [[725, 642, 112, 0], [960, 640, 134, 0], [1096, 622, 138, 3], [1146, 648, 124, 0], [820, 636, 106, 0, 1], [1256, 640, 112, 0]] },
    { ball: [286, 261, 57, -4], P: ['18 410 48 448 96 612 128 512 184 508 134 440 190 384 44 694 8 830 138 716 114 890 r', '828 544 832 566 838 632 806 596 810 624 854 596 850 624 830 666 826 700 846 666 846 700 b', '970 536 972 562 972 628 950 594 958 618 996 592 992 620 962 658 976 682 982 658 986 682 b', '885 516 880 552 864 652 828 522 866 506 936 528 898 508 830 722 806 802 862 736 846 814 b', '918 596 917 622 912 736 878 672 858 744 956 668 968 738 850 778 830 862 966 778 988 862 b', '1082 540 1082 566 1084 636 1056 600 1058 630 1108 600 1108 630 1074 674 1072 712 1096 674 1098 712 b'],
      F: [[638, 652, 124, 0], [740, 640, 110, 0], [784, 676, 152, 0], [1146, 640, 110, 1], [1026, 636, 106, 4], [1262, 642, 114, 0, 1]] },
    { ball: null, P: ['252 545 236 576 208 668 206 622 214 652 254 624 272 646 224 710 176 756 220 716 196 772 r', '677 558 666 592 672 684 634 632 648 668 702 628 738 642 712 722 690 782 696 730 704 784 r*', '1013 566 1018 592 1020 638 984 594 956 592 1048 606 1042 632 1014 668 1026 700 1046 660 1050 680 f', '1255 561 1260 590 1265 652 1240 624 1228 638 1288 618 1284 644 1244 688 1264 732 1286 692 1306 738 l', '1370 546 1390 582 1418 692 1380 638 1402 676 1420 642 1434 712 1420 756 1446 838 1446 760 1470 804 l', '1577 531 1590 566 1608 644 1562 592 1546 616 1628 606 1618 638 1598 690 1598 738 1640 690 1662 728 l'],
      F: [[742, 676, 150, 0], [857, 674, 152, 0], [936, 634, 104, 0], [1110, 668, 138, 0], [1168, 652, 114, 0, 1], [1212, 638, 106, 4]] },
  ];
  const INK = '#05070d', SKIN = '#fbe3c4', near6 = '#9adcf8', far6 = '#c93a2b', f1 = (n) => Math.round(n * 10) / 10;
  /* a limb is the outline round two circles; ink goes under the paper, which sits slightly off it */
  const limb = (a, b, ra, rb) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, p = (q, r, s) => f1(q[0] + nx * r * s) + ' ' + f1(q[1] + ny * r * s);
    return `M${p(a, ra, 1)}A${f1(ra)} ${f1(ra)} 0 0 1 ${p(a, ra, -1)}L${p(b, rb, -1)}A${f1(rb)} ${f1(rb)} 0 0 1 ${p(b, rb, 1)}Z`;
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function person(j, face, H, shirt, detail) {
    const [head, neck0, hip, eL, hL, eR, hR, kL, aL, kR, aR] = j, neck = mix(neck0, head, 0.3), side = face === 'l' || face === 'r', w = Math.max(1.5, H * 0.013), o = H * 0.008;
    const part = (d, c) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${f1(w * 2)}" stroke-linejoin="round"/><path d="${d}" fill="${c}" transform="translate(${f1(o)} ${f1(o)})"/>`;
    /* several pieces of one garment: ink under all of them first, so no lines cross the inside */
    const whole = (list, c) => { const d = list.join(''); return part(d, c); };
    const L = Math.hypot(hip[0] - neck[0], hip[1] - neck[1]) || 1, ax = [(hip[0] - neck[0]) / L, (hip[1] - neck[1]) / L], px = [ax[1], -ax[0]], out = (p, s, t) => [p[0] + px[0] * s + ax[0] * t, p[1] + px[1] * s + ax[1] * t];
    const sw = H * (side ? 0.076 : 0.108), hw = H * (side ? 0.07 : 0.086), sL = out(neck, -sw * 0.72, H * 0.042), sR = out(neck, sw * 0.72, H * 0.042), qL = out(hip, -hw * 0.55, 0), qR = out(hip, hw * 0.55, 0);
    const shoe = (a, k) => { const dir = face === 'l' ? -1 : face === 'r' ? 1 : (a[0] - k[0] < 0 ? -0.35 : 0.35); return part(limb([a[0] - dir * H * 0.012, a[1] + H * 0.022], [a[0] + dir * H * 0.062, a[1] + H * 0.03], H * 0.025, H * 0.019), '#fff7ec'); };
    const leg = (q, k, a) => shoe(a, k) + part(limb(q, k, H * 0.05, H * 0.035) + limb(k, a, H * 0.036, H * 0.021), SKIN) + (detail ? `<path d="${limb(mix(k, q, 0.12), mix(k, a, 0.16), H * 0.037, H * 0.034)}" fill="${INK}"/>` : '');
    const shorts = whole([limb(qL, mix(qL, kL, 0.64), H * 0.06, H * 0.056), limb(qR, mix(qR, kR, 0.64), H * 0.06, H * 0.056)], '#14284f');
    const arm = (s, e, h) => part(limb(s, e, H * 0.032, H * 0.026) + limb(e, h, H * 0.026, H * 0.017) + limb(h, mix(h, [2 * h[0] - e[0], 2 * h[1] - e[1]], 0.16), H * 0.021, H * 0.016), SKIN);
    const sleeve = (s, e) => limb(s, mix(s, e, 0.62), H * 0.041, H * 0.043);
    const pt = (p) => f1(p[0]) + ' ' + f1(p[1]), A = out(neck, -sw, H * 0.03), B = out(neck, sw, H * 0.03), C = out(hip, hw, H * 0.03), D = out(hip, -hw, H * 0.03), n1 = out(neck, -H * 0.03, 0), n2 = out(neck, H * 0.03, 0);
    const body = `M${pt(n1)}L${pt(n2)}Q${pt(out(neck, sw * 0.9, 0))} ${pt(B)}Q${pt(out(neck, sw * 0.95, L * 0.55))} ${pt(C)}L${pt(D)}Q${pt(out(neck, -sw * 0.95, L * 0.55))} ${pt(A)}Q${pt(out(neck, -sw * 0.9, 0))} ${pt(n1)}Z`;
    const r = H * 0.057, X = f1(head[0]), Y = f1(head[1]), R = f1(r), t = f1((Math.atan2(neck[1] - head[1], neck[0] - head[0]) * 180) / Math.PI - 90);
    const hair = { b: `M${-R * 1.08} ${R * 0.55}C${-R * 1.5} ${-R * 1.5} ${R * 1.5} ${-R * 1.5} ${R * 1.08} ${R * 0.55}Q0 ${R * 1.25} ${-R * 1.08} ${R * 0.55}Z`, f: `M${-R * 1.1} ${-R * 0.05}C${-R * 1.4} ${-R * 1.7} ${R * 1.4} ${-R * 1.7} ${R * 1.1} ${-R * 0.05}Q${R * 0.3} ${-R * 0.75} ${-R * 1.1} ${-R * 0.05}Z`, r: `M${-R * 0.85} ${R * 0.75}C${-R * 1.75} ${-R * 0.7} ${-R * 0.6} ${-R * 1.6} ${R * 0.35} ${-R * 1.3}Q${R * 1.2} ${-R * 1.1} ${R * 1.02} ${-R * 0.4}Q${R * 0.2} ${-R * 0.5} ${-R * 0.05} ${R * 0.1}Q${-R * 0.3} ${R * 0.6} ${-R * 0.85} ${R * 0.75}Z` };
    const top = part(limb(mix(neck, head, -0.1), head, H * 0.034, H * 0.03), SKIN) + `<g transform="translate(${X} ${Y}) rotate(${t})${face === 'l' ? ' scale(-1 1)' : ''}"><ellipse rx="${f1(r * 0.93)}" ry="${f1(r * 1.14)}" fill="${SKIN}" stroke="${INK}" stroke-width="${f1(w)}"/><path d="${hair[face === 'l' ? 'r' : face].replace(/-?\d+\.\d+/g, (n) => f1(+n))}" fill="${INK}"/></g>`;
    const shirtAll = whole([body, sleeve(sL, eL), sleeve(sR, eR)], shirt);
    /* a hand resting on the body goes over the shirt; one behind the back or raised goes under the sleeve */
    const arms = arm(sL, eL, hL) + arm(sR, eR, hR), up = hL[1] < head[1] + r || hR[1] < head[1] + r;
    return `<ellipse cx="${f1((aL[0] + aR[0]) / 2)}" cy="${f1(Math.max(aL[1], aR[1]) + H * 0.045)}" rx="${f1(H * 0.17)}" ry="${f1(H * 0.026)}" fill="#8c2a1c" opacity=".45"/>` + leg(qL, kL, aL) + leg(qR, kR, aR) + shorts + (up ? arms + shirtAll + top : shirtAll + arms + part(sleeve(sL, eL) + sleeve(sR, eR), shirt) + part(body, shirt).replace(/^<path[^>]*>/, '') + top);
  }
  const POSE = [
    [0.02, 0.93, 0, 0.8, -0.02, 0.5, -0.13, 0.66, -0.06, 0.56, 0.12, 0.65, 0.1, 0.54, -0.09, 0.28, -0.1, 0.04, 0.08, 0.27, 0.1, 0.04, 'f'],
    [0.05, 0.78, 0.02, 0.67, -0.05, 0.42, -0.1, 0.52, 0.03, 0.44, 0.15, 0.52, 0.2, 0.46, -0.15, 0.25, -0.13, 0.04, 0.1, 0.24, 0.13, 0.04, 'r'],
    [0, 0.93, 0, 0.81, 0, 0.51, -0.1, 0.98, -0.09, 1.18, 0.1, 0.98, 0.09, 1.18, -0.05, 0.27, -0.06, 0.04, 0.05, 0.26, 0.05, 0.02, 'f'],
    [-0.02, 0.94, 0, 0.82, 0.03, 0.52, -0.14, 0.86, -0.2, 0.98, 0.1, 0.98, 0.02, 1.16, -0.02, 0.28, 0.08, 0.08, 0.1, 0.28, 0.16, 0.1, 'l'],
    [0, 0.94, 0, 0.82, 0, 0.5, -0.12, 0.66, -0.11, 0.49, 0.12, 0.66, 0.11, 0.49, -0.05, 0.27, -0.055, 0.04, 0.05, 0.27, 0.055, 0.04, 'f'],
  ];
  const pairs = (n) => n.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []);
  const farPlayer = ([x, y, h, pose, lib]) => { const p = POSE[pose], m = pose === 1 && x > 1000 ? -1 : 1, j = pairs(p.slice(0, 22)).map(([a, b]) => [x + a * h * m, y - b * h]); if (m < 0) for (const [a, b] of [[3, 5], [4, 6], [7, 9], [8, 10]]) [j[a], j[b]] = [j[b], j[a]]; return person(j, m < 0 ? 'l' : p[22], h, lib ? '#fff7ec' : far6, false); };
  const nearPlayer = (s, flip) => {
    const n = s.split(' '), tag = n.pop(), j = pairs(n.map(Number)).map(([x, y]) => [flip ? 1880 - x : x, y]), d = (a, b) => Math.hypot(j[a][0] - j[b][0], j[a][1] - j[b][1]);
    if (flip) for (const [a, b] of [[3, 5], [4, 6], [7, 9], [8, 10]]) [j[a], j[b]] = [j[b], j[a]];
    const sizes = [d(1, 2) / 0.29, Math.max(d(2, 7), d(2, 9)) / 0.235, Math.max(d(7, 8), d(9, 10)) / 0.235].sort((a, b) => a - b), face = tag[0];
    return person(j, flip && face === 'l' ? 'r' : flip && face === 'r' ? 'l' : face, sizes[1], tag[1] ? '#fff7ec' : near6, true);
  };
  /* the ball: sand paper with dark blue swirls */
  const swirl = [0, 120, 240].map((a) => `<path d="M50 53C44 38 48 18 66 3" transform="rotate(${a} 50 50)"/>`).join('');
  const seams = [0, 120, 240].map((a) => `<path d="M61 47C58 34 64 20 80 11" transform="rotate(${a} 50 50)"/>`).join('');
  const drawBall = (x, y, w, turn) => `<svg x="${f1(x - w / 2)}" y="${f1(y - w / 2)}" width="${f1(w)}" height="${f1(w)}" viewBox="0 0 100 100"><clipPath id="bc"><circle cx="50" cy="50" r="46"/></clipPath><g transform="rotate(${turn || 0} 50 50)"><circle cx="50" cy="50" r="46" fill="#f0b64e"/><g clip-path="url(#bc)" fill="none"><g stroke="#1d3a86" stroke-width="15">${swirl}</g><g stroke="${INK}" stroke-width="2.200">${w > 40 ? seams : ''}</g></g><circle cx="50" cy="50" r="46" fill="none" stroke="${INK}" stroke-width="${w < 30 ? 7 : 5}"/></g></svg>`;
  const drawBlur = (x, y, w, deg) => { const r = w * 0.33, l = w / 2 - r; return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(deg)})"><path d="${limb([-l, 0], [l, 0], r, r)}" fill="#e3a94c" opacity=".55"/><path d="${limb([-l * 0.45, 0], [l * 0.45, 0], r * 0.86, r * 0.86)}" fill="#f0b64e"/><path d="M${f1(-l * 1.1)} ${f1(-r * 0.35)}H${f1(l * 1.2)}M${f1(-l * 1.3)} ${f1(r * 0.4)}H${f1(l)}" stroke="#1d3a86" stroke-width="${f1(r * 0.26)}" stroke-linecap="round" opacity=".75"/></g>`; };

  const BACK = (() => {
    const R = rng(12), j = (n) => f1((R() - 0.5) * n), lamps = [[497, 27, 60], [1168, 31, 56], [1765, 38, 62], [665, 217, 40], [1090, 220, 38], [1470, 220, 40], [742, 303, 28], [1050, 305, 28], [1332, 305, 28], [1672, 306, 32], [790, 358, 22], [1030, 359, 22], [1246, 358, 22], [1512, 358, 24]];
    let s = `<rect width="${W}" height="${H}" fill="#070b16"/>`;
    for (let i = 0; i < 9; i++) { const y = [18, 78, 134, 186, 234, 278, 318, 354, 386][i]; s += `<path d="M${372 + y * 1.03} ${y}L1920 ${y + 6 + (8 - i)}" stroke="#101d3a" stroke-width="${f1(15 - i * 1.4)}"/>`; }
    s += `<path d="M770 0H838L918 436H902ZM1236 0H1304L1048 436H1032ZM1790 0H1920L1160 420H1142ZM1920 120V178L1270 428H1254Z" fill="#14284f"/><path d="M986 0H1084L986 444H960Z" fill="#1b3465"/>`;
    s += lamps.map(([x, y, w]) => `<path d="M${x - w / 2} ${y + j(3)}L${x + w / 2} ${y + j(3)}L${x + w / 2 - 2} ${y + w * 0.3}L${x - w / 2 + 2} ${y + w * 0.3}Z" fill="#fff7ec"/>`).join('');
    /* far wall, side wall, door */
    s += `<path d="M796 416L1920 408V600H796Z" fill="#1d3869"/><path d="M912 416V600M1036 416V600M1150 416V600M1262 414V600M1386 413V600M1530 412V600M1720 411V600" stroke="#14284f" stroke-width="14"/><path d="M0 0H366L800 416V640L0 722Z" fill="#162c57"/><path d="M588 340L658 376V600H588Z" fill="#0b1730"/><path d="M366 0L800 416" stroke="${INK}" stroke-width="7"/>`;
    /* crowd: plain paper people, no faces */
    const tones = ['#0f1e3e', '#2f5096', '#14284f', '#3a5fa8', '#0b1730'];
    for (let row = 0; row < 3; row++) for (let x = 500 + row * 9; x < 1925; x += 25 - row * 1) { if (row && x > 1395 && x < 1450) continue; const y = 546 + row * 19 + (R() - 0.5) * 10, c = tones[Math.floor(R() * 5)]; s += `<path d="M${f1(x - 13)} ${f1(y + 48)}Q${f1(x - 14)} ${f1(y + 11)} ${f1(x)} ${f1(y + 10)}Q${f1(x + 14)} ${f1(y + 11)} ${f1(x + 13)} ${f1(y + 48)}Z" fill="${c}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="8.500" fill="${tones[(row * 2 + Math.floor(R() * 2)) % 5]}"/>`; }
    /* floor */
    s += `<path d="M0 722L470 634H1920V1080H0Z" fill="#a9321f"/><path d="M690 627H1190L1920 896V1035L0 1040V857Z" fill="#f2602a"/>`;
    s += `<path d="M${[-900, -500, -150, 130, 380, 610, 850, 1090, 1330, 1580, 1860, 2200, 2650].map((x) => { const t = 700 + ((x + 900) / 3550) * 480; return `${f1(t)} 700L${x} 1035`; }).join('M')}" stroke="#d94f1e" stroke-width="3" fill="none"/>`;
    s += `<path d="M690 627H1190M612 657H1262M516 685H1350M386 730H1468" stroke="#fff7ec" stroke-width="4" fill="none"/><path d="M690 627L0 857M1190 627L1920 896M0 1040L1920 1034" stroke="#fff7ec" stroke-width="7" fill="none"/><path d="M0 1046L1920 1040V1080H0Z" fill="#a9321f"/>`;
    /* referee stand and scorer's table */
    s += person(pairs([394, 408, 392, 430, 392, 486, 380, 458, 412, 460, 408, 456, 428, 456, 386, 512, 386, 540, 400, 512, 400, 540]), 'r', 190, '#e3a94c', false).replace(/<ellipse[^>]*opacity[^>]*>/, '') + `<path d="M334 516L412 511L418 688L328 690Z" fill="#14284f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M414 513H448L454 684L416 688ZM286 603L328 601V689L286 688Z" fill="#0b1730" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
    s += `<path d="M1406 516H1443L1440 688H1402ZM1786 517H1828L1832 686H1788Z" fill="#0b1730" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M1448 604H1548V688H1446Z" fill="#14284f" stroke="${INK}" stroke-width="5"/><path d="M1586 628L1782 640L1776 728L1590 712Z" fill="#e3a94c" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
    return s;
  })();
  const NET = `<path d="${Array.from({ length: 42 }, (_, i) => `M${f1(500 + i * 20.6)} 462L${f1(494 + i * 21.2)} 548`).join('')}M498 480H1352M496 498H1356M494 515H1360M492 532H1364" stroke="#fff7ec" stroke-width="1.600" opacity=".5" fill="none"/><path d="M496 460L1346 460" stroke="${INK}" stroke-width="13"/><path d="M496 459L1346 459" stroke="#fff7ec" stroke-width="8"/><path d="M488 549L1368 551" stroke="#fff7ec" stroke-width="5"/><path d="M430 455V516M1420 458V518" stroke="#e3a94c" stroke-width="8"/><path d="M430 460L496 459M1346 459L1420 461M430 546L488 549M1368 551L1410 548" stroke="${INK}" stroke-width="3"/><path d="M515 380V548M1346 380V548" stroke="#c93a2b" stroke-width="5"/>`;
  /* far team, net, near team; the ball goes in front of everyone, or behind the near team when it is hidden */
  const crew = (n, flip) => { const S = SHOTS[n], depth = (s) => { const v = s.split(' '); return Math.max(+v[17], +v[21]); }; return { far: S.F.slice().sort((a, b) => a[1] - b[1]).map((f) => farPlayer(flip ? [1880 - f[0], ...f.slice(1)] : f)).join(''), near: S.P.slice().sort((a, b) => depth(a) - depth(b)).map((p) => nearPlayer(p, flip)).join('') }; };
  const picture = (c, ball, hidden) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${BACK}${c.far}${NET}${hidden ? ball : ''}${c.near}${hidden ? '' : ball}</svg>`);
  const practiceShot = (n) => { const S = SHOTS[n], b = S.ball, e = S.extra; return { imageUrl: picture(crew(n), (e ? drawBall(e[0], e[1], e[2], 40) : '') + (b ? (b[3] != null ? drawBlur(b[0], b[1], b[2], b[3]) : drawBall(b[0], b[1], b[2], n * 47)) : ''), false), answer: b ? { visible: true, x: b[0], y: b[1] } : { visible: false, x: null, y: null } }; };
  /* a made-up match moment: one of the traced line-ups with a new ball flight */
  function scene(seed, want) {
    const R = rng(seed), kind = want || (R() < 0.16 ? 'hidden' : R() < 0.22 ? 'blur' : 'plain'), n = Math.floor(R() * SHOTS.length), flip = R() < 0.5, c = crew(n, flip);
    const at = [0, 3, 6, 9, 12, 14][Math.floor(R() * 6)], w = 19 + R() * 22, vx = (R() < 0.5 ? 1 : -1) * (12 + R() * 22), vy = -10 + R() * 22;
    let bx = 420 + R() * 1080, by = 90 + R() * 330;
    if (kind === 'hidden') { const big = SHOTS[n].P.filter((p) => / b\*?$/.test(p)), p = big[big.length - 1] || SHOTS[n].P[5], v = p.split(' ').map(Number); bx = (v[2] + v[4]) / 2; by = (v[3] + v[5]) / 2; if (flip) bx = 1880 - bx; }
    const size = kind === 'hidden' ? 20 : w;
    const extra = R() < 0.3 ? drawBall(1560 + R() * 250, 380 + R() * 60, 14, 30) : '';
    const frame = (i) => { const d = i - at, x = bx + vx * d, y = by + vy * d + 0.9 * d * d; return picture(c, extra + (kind === 'blur' ? drawBlur(x, y, w * 1.9, (Math.atan2(vy + 1.8 * d, vx) * 180) / Math.PI) : drawBall(x, y, size, i * 24)), kind === 'hidden'); };
    const clip = [];
    for (let i = Math.max(0, at - 4); i <= Math.min(14, at + 4); i++) clip.push(i);
    let made; /* the clip is only drawn when someone plays it */
    return { imageUrl: frame(at), get clipUrls() { return (made = made || clip.map(frame)); }, at: { x: bx, y: by }, answer: kind === 'hidden' ? { visible: false, x: null, y: null } : { visible: true, x: bx, y: by } };
  }

  /* ---------- made-up team ---------- */
  const fresh = () => ({
    goal: 1200, done: 640, settled: [], fill: { checked: 84, goal: 120, wrong: 3 },
    helpers: [
      { helperId: 'h1', code: 'SKY111', nickname: 'Skyler', color: '#9adcf8', all: 312, week: 104, acc: 0.987, streak: 12, checks: Array(40).fill(1), answers: 371, activeMinutes: 34, secondsPerFrame: 5.5 },
      { helperId: 'h2', code: 'MOOSE2', nickname: 'Moose', color: '#f2602a', all: 288, week: 96, acc: 0.981, streak: 10, checks: Array(40).fill(1), answers: 340, activeMinutes: 27, secondsPerFrame: 4.8 },
      { helperId: 'h3', code: 'SPIKE7', nickname: 'Pancake', color: '#e3a94c', all: 251, week: 80, acc: 0.975, streak: 9, answers: 298, activeMinutes: 26, secondsPerFrame: 5.2, today: 12, checking: 34, checks: Array(39).fill(1).concat(0), tutorialDone: true },
      { helperId: 'h4', code: 'NOOR44', nickname: 'Noor', color: '#ffffff', all: 236, week: 71, acc: 0.971, streak: 8, checks: Array(40).fill(1), answers: 283, activeMinutes: 30, secondsPerFrame: 6.4 },
      { helperId: 'h5', code: 'PAUSE1', nickname: 'Dig', color: '#7f9ee0', all: 193, week: 12, acc: 0.925, streak: 0, answers: 260, activeMinutes: 15, secondsPerFrame: 3.4, status: 'paused', pauses: 1, tutorialDone: true, checks: Array(37).fill(1).concat(0, 0, 0) },
      { helperId: 'h6', code: 'NEW123', nickname: 'Rookie', color: '#ff9c78', all: 0, week: 0, acc: null, streak: 0, answers: 0, activeMinutes: 0, secondsPerFrame: 0 },
      { helperId: 'h7', code: 'LAST05', nickname: 'Closer', color: '#c9b6ff', all: 44, week: 9, acc: 0.975, streak: 2, answers: 52, activeMinutes: 5, secondsPerFrame: 5.6, tutorialDone: true, left: 5, checks: Array(39).fill(1).concat(0) },
      { helperId: 'h0', code: 'OWNER1', nickname: 'Coach', color: '#fff7ec', isAdmin: true, all: 0, week: 0, acc: null, streak: 0, answers: 0, activeMinutes: 0, secondsPerFrame: 0, tutorialDone: true },
    ],
  });
  let db;
  try { db = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
  if (!db || !db.helpers) db = fresh();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(db)); } catch (e) {} };
  let me = db.helpers.find((h) => h.code === 'SPIKE7') || db.helpers[0];
  const tasks = new Map(), log = [];
  let lastSent = null;

  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const state = (h) => h.status === 'paused' ? 'paused' : (h.checks || []).length < 20 ? 'warmup' : 'ok';
  const shown = (h) => (state(h) === 'warmup' ? null : h.acc);
  const alive = () => { online(); if (me.status === 'disabled') throw fail('SESSION_ENDED'); };
  const rollDay = (h) => { if (h.day !== today()) { if (h.day) h.today = 0; h.day = today(); } };
  const points = (n, acc) => n + (acc >= 0.98 ? Math.floor(n / 100) * 10 : 0);

  window.api = {
    async login(code) {
      online();
      const h = db.helpers.find((x) => x.code === String(code).trim().toUpperCase() && x.status !== 'disabled');
      await wait();
      if (!h) throw fail('BAD_CODE');
      me = h; rollDay(h); save();
      return { helperId: h.helperId, nickname: h.nickname, color: h.color, isAdmin: !!h.isAdmin, tutorialDone: !!h.tutorialDone, status: state(h),
        /* extras the design uses if present */ todayCount: h.today || 0, streak: h.streak, accuracy: shown(h), needsAdmin: state(h) === 'paused' && h.pauses > 1 };
    },
    async finishTutorial() { alive(); me.tutorialDone = true; save(); return wait({ ok: true }); },
    async getPractice(n) {
      alive();
      /* a mix every time: clear balls, a blurry one, and one you can't see */
      const mixUp = (l) => l.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]), clear = mixUp([0, 1, 4, 5, 6, 7]), blur = mixUp([2, 8]), gone = mixUp([3, 9]);
      const pick = n >= 10 ? mixUp(clear.concat(blur, gone)) : n === 1 ? [5] : [clear[0]].concat(mixUp([clear[1], clear[2], blur[0], gone[0]])).slice(0, n), run = Date.now();
      return wait(pick.map((k, i) => { const p = practiceShot(k), practiceId = 'p' + run + '-' + i; tasks.set(practiceId, p.answer); return { practiceId, imageUrl: p.imageUrl, answer: p.answer }; }));
    },
    async finishPractice(results) {
      alive();
      const good = results.filter((r) => { const a = tasks.get(r.practiceId); return a && a.visible === r.visible && (!a.visible || Math.hypot(a.x - r.x, a.y - r.y) <= 10); }).length;
      const passed = results.length >= 10 ? good >= 9 : good >= 4;
      if (passed && me.status === 'paused' && (me.pauses || 0) < 2) { me.status = 'ok'; me.checks = []; }
      save();
      return wait({ passed, status: state(me) });
    },
    async nextFrames(n) {
      alive();
      if (me.left != null) { n = Math.min(n, me.left); me.left -= n; save(); }
      return wait(Array.from({ length: n }, () => {
        const s = scene(Math.floor(Math.random() * 1e9)), taskId = id();
        tasks.set(taskId, { ...s.answer, check: Math.random() < 1 / 8 });
        return { taskId, imageUrl: s.imageUrl, get clipUrls() { return s.clipUrls; } };
      }), 260);
    },
    async submit({ taskId, visible, x, y, activeMs }) {
      alive(); rollDay(me);
      const t = tasks.get(taskId);
      if (!t || !t.sent) {
        me.today = (me.today || 0) + 1; me.answers++; me.activeMinutes += (activeMs || 0) / 60000;
        me.checking = (me.checking || 0) + 1;
        if (me.checking > 34) { me.checking--; me.all++; me.week++; if (me.all % 2) db.done = Math.min(db.goal, db.done + 1); }
        if (me.today === 20) me.streak++;
        if (t) {
          t.sent = true;
          if (t.check) (me.checks = me.checks || []).push(t.visible === visible && (!visible || Math.hypot(t.x - x, t.y - y) <= 10) ? 1 : 0);
        }
        log.push({ helperId: me.helperId, taskId, visible, x, y, activeMs });
        lastSent = taskId;
        /* accuracy and pauses move only every 10 answers, so a change never points at one picture */
        if (me.answers % 10 === 0) {
          const c = (me.checks = (me.checks || []).slice(-40));
          if (c.length >= 20) { me.acc = c.reduce((a, b) => a + b, 0) / c.length; if (me.acc < 0.95) { me.status = 'paused'; me.pauses = (me.pauses || 0) + 1; me.checking = 0; } }
        }
        save();
      }
      return wait({ ok: true, status: state(me), todayCount: me.today, streak: me.streak, accuracy: shown(me), needsAdmin: state(me) === 'paused' && me.pauses > 1 });
    },
    async undo(taskId) {
      alive();
      const t = tasks.get(taskId);
      if (taskId !== lastSent || !t) return wait({ ok: false });
      t.sent = false; lastSent = null; log.pop(); me.today--; me.answers--; me.checking = Math.max(0, me.checking - 1); if (t.check) me.checks.pop(); save();
      return wait({ ok: true });
    },
    async getLeaderboard(range) {
      alive();
      const rows = db.helpers.filter((h) => !h.isAdmin && h.status !== 'disabled').map((h) => { const accepted = range === 'week' ? h.week : h.all; return { helperId: h.helperId, nickname: h.nickname, color: h.color, accepted, accuracy: h.acc, streak: h.streak, points: points(accepted, h.acc), me: h === me }; })
        .filter((r) => r.accepted >= 20).sort((a, b) => b.points - a.points);
      return wait({ teamDone: db.done, teamGoal: db.goal, rows });
    },
    async getMyStats() {
      alive();
      const b = [];
      if (me.all >= 10) b.push('first10'); if (me.all >= 100) b.push('first100'); if (me.streak >= 7) b.push('streak7');
      if (me.all >= 200 && me.acc >= 0.98) b.push('sharpshooter'); if (me.all > 240) b.push('night'); if (db.done >= db.goal) b.push('goal');
      return wait({ accepted: me.all, checking: me.checking || 0, accuracy: shown(me), streak: me.streak, badges: b });
    },
    async adminOverview() { online(); return wait({ helpers: db.helpers.filter((h) => !h.isAdmin).map((h) => ({ helperId: h.helperId, nickname: h.nickname, color: h.color, answers: h.answers, accuracy: h.acc, activeMinutes: Math.round(h.activeMinutes), secondsPerFrame: h.secondsPerFrame, status: h.status === 'disabled' ? 'disabled' : state(h) })) }); },
    async adminDisputes() {
      online();
      const near = (t, n, dx, dy) => ({ nickname: n, visible: true, x: Math.round(t.x + dx), y: Math.round(t.y + dy) }), none = (n) => ({ nickname: n, visible: false, x: null, y: null });
      return wait([
        ['f1', 'helpers', 'plain', 31, () => null, (t) => [near(t, 'Skyler', -2, 1), near(t, 'Moose', 24, -14), near(t, 'Noor', -19, 22)]],
        ['g1', 'golden', 'blur', 77, (t) => ({ visible: true, x: Math.round(t.x + 38), y: Math.round(t.y - 9) }), (t) => [near(t, 'Skyler', 1, -1), near(t, 'Moose', -2, 2), near(t, 'Dig', 2, 1)]],
        ['f2', 'helpers', 'hidden', 123, () => null, (t) => [none('Moose'), near(t, 'Dig', 30, -34), near(t, 'Pancake', -26, 12)]],
        ['g2', 'golden', 'plain', 58, () => ({ visible: false, x: null, y: null }), (t) => [near(t, 'Noor', 0, 1), near(t, 'Pancake', 2, -2), near(t, 'Skyler', -1, 0)]],
      ].filter((d) => !db.settled.includes(d[0])).map(([frameId, kind, look, seed, owner, helpers]) => {
        const c = scene(seed, look);
        return { frameId, kind, imageUrl: c.imageUrl, ownerAnswer: owner(c.at), answers: helpers(c.at) };
      }));
    },
    async adminResolve(frameId, answer) {
      const d = (await this.adminDisputes()).find((x) => x.frameId === frameId);
      if (!d) return { ok: true };
      db.settled.push(frameId); log.push({ frameId, owner: true, ...answer });
      if (d.kind === 'helpers') db.done++;
      /* a golden answer that was wrong: the helpers who had it right get their point back, and nobody stays paused for it */
      else d.answers.forEach((a) => {
        const right = a.visible === answer.visible && (!a.visible || Math.hypot(a.x - answer.x, a.y - answer.y) <= 10), h = db.helpers.find((x) => x.nickname === a.nickname);
        const miss = h && h.checks ? h.checks.lastIndexOf(0) : -1;
        if (!right || miss < 0) return;
        h.checks[miss] = 1; h.acc = h.checks.reduce((n, v) => n + v, 0) / h.checks.length;
        if (h.status === 'paused' && h.acc >= 0.95) { h.status = 'ok'; h.pauses = Math.max(0, (h.pauses || 0) - 1); }
      });
      save();
      return wait({ ok: true });
    },
    async adminFillCheck() { online(); return wait({ ...db.fill }); },
    async adminSetStatus(helperId, status) { online(); const h = db.helpers.find((x) => x.helperId === helperId); if (h.status === 'paused' && status === 'ok') { h.checks = []; h.pauses = 0; } h.status = status; save(); return wait({ ok: true }); },
    async adminAddHelper(nickname) {
      online();
      const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => abc[n % 32]).join('');
      db.helpers.push({ helperId: 'h' + id(), code, nickname, color: ['#9adcf8', '#f2602a', '#e3a94c', '#ffffff'][db.helpers.length % 4], all: 0, week: 0, acc: null, streak: 0, answers: 0, activeMinutes: 0, secondsPerFrame: 0 });
      save(); return wait({ code });
    },
    async adminExport() { online(); return wait(new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), size: [W, H], answers: log }, null, 2)], { type: 'application/json' })); },
  };
})();

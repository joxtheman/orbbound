// The medallion in the top corner: the hero's silhouette and, curved around
// it, the slots that orbs fit into. One orb so far; two slots wait, empty.
const ORB_SLOTS = 3;
const ORBS_HELD = 1;

// `middle` is its centre line, and its rightmost slot touches `right`.
function drawOrbSlots(right, middle, time) {
  const k = menu.touch ? 0.95 : 0.8; // phones draw everything small
  const R = 30;
  const circle = (x, y, r, fill, stroke, width = 1.5) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  };
  ctx.save();
  ctx.translate(right - (R + 15) * k, middle);
  ctx.scale(k, k);

  circle(0, 0, R, 'rgba(10, 13, 30, 0.72)', 'rgba(191, 246, 246, 0.25)', 1);

  // The hero: pointed hood, two eyes, and a cloak torn by the wind.
  ctx.fillStyle = '#f4ecd8';
  ctx.beginPath(); // cloak
  ctx.moveTo(-7, -4);
  ctx.quadraticCurveTo(-13, 8, -23, 20);
  ctx.lineTo(-13, 18);
  ctx.lineTo(-15, 25);
  ctx.lineTo(-6, 20);
  ctx.lineTo(-3, 26);
  ctx.lineTo(2, 21);
  ctx.lineTo(11, 22);
  ctx.quadraticCurveTo(10, 8, 7, -3);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-4, 19, 4, 9); // legs
  ctx.fillRect(4, 19, 4, 9);
  ctx.beginPath(); // hood, its point streaming back
  ctx.moveTo(-28, -17);
  ctx.quadraticCurveTo(-14, -20, -9, -27);
  ctx.bezierCurveTo(0, -36, 17, -30, 17, -15);
  ctx.bezierCurveTo(17, -2, 4, 2, -5, -2);
  ctx.quadraticCurveTo(-13, -8, -12, -13);
  ctx.quadraticCurveTo(-18, -16, -28, -17);
  ctx.fill();
  ctx.fillStyle = '#111a2e'; // the shadow under the hood
  ctx.beginPath();
  ctx.ellipse(6, -14, 8, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(4, -15, 1.7, '#e6fdff');
  circle(10, -15, 1.7, '#e6fdff');
  ctx.strokeStyle = '#f4ecd8'; // the arm that throws
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(3, 3);
  ctx.lineTo(18, 9);
  ctx.stroke();

  // The slots, down the right side: the first holds the orb, the rest wait.
  for (let i = 0; i < ORB_SLOTS; i++) {
    const a = -0.45 + i * 0.6;
    const x = Math.cos(a) * (R + 10), y = Math.sin(a) * (R + 10);
    circle(x, y, 8.5, 'rgba(10, 13, 30, 0.95)', i < ORBS_HELD ? '#bff6f6' : '#7d87a5', 2);
    if (i < ORBS_HELD) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 17);
      glow.addColorStop(0, `rgba(143, 227, 232, ${0.55 + 0.25 * pulse})`);
      glow.addColorStop(1, 'rgba(143, 227, 232, 0)');
      circle(x, y, 17, glow);
      circle(x, y, 6, '#bff6f6');
      circle(x - 1.5, y - 1.5, 3, '#ffffff');
    } else { // an empty socket: a dim hollow with a shine on its lower lip
      circle(x, y, 5.5, 'rgba(125, 135, 165, 0.22)', 'rgba(0, 0, 0, 0.6)', 1);
      ctx.strokeStyle = 'rgba(200, 210, 235, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0.25, Math.PI * 0.75);
      ctx.stroke();
    }
  }
  ctx.restore();
}

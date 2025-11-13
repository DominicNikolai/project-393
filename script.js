window.addEventListener('load', function () {
  const NBREF = 3; // integer the greater this number is,the closer charges are
  const NBREFHEX = 2; // integerthe greater this number is,the closer charges are
  const RADIUS = 2;
  const PART_MIN = 2; // min number of particles starting from each positive source
  const PART_MAX = 16; // max number of particles starting from each positive source
  const SPEEDANIM = 1; // float
  const SPEEDPART = 2; // float

  let canv, ctx; // canvas and context

  let maxx, maxy; // canvas dimensions

  let nbPos, nbNeg;
  let arrPos, arrNeg;
  let particles;

  // for animation
  let tStampRef; // time stamp ref for animation
  let events;

  // shortcuts for Math.
  const mrandom = Math.random;
  const mfloor = Math.floor;
  const mround = Math.round;
  const mceil = Math.ceil;
  const mabs = Math.abs;
  const mmin = Math.min;
  const mmax = Math.max;

  const mPI = Math.PI;
  const mPIS2 = Math.PI / 2;
  const mPIS3 = Math.PI / 3;
  const m2PI = Math.PI * 2;
  const m2PIS3 = (Math.PI * 2) / 3;
  const msin = Math.sin;
  const mcos = Math.cos;
  const matan2 = Math.atan2;

  const mhypot = Math.hypot;
  const msqrt = Math.sqrt;

  const rac3 = msqrt(3);
  const rac3s2 = rac3 / 2;

  //------------------------------------------------------------------------

  function alea(mini, maxi) {
    // random number in given range

    if (typeof maxi == 'undefined') return mini * mrandom(); // range 0..mini

    return mini + mrandom() * (maxi - mini); // range mini..maxi
  }
  // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
  function intAlea(mini, maxi) {
    // random integer in given range (mini..maxi - 1 or 0..mini - 1)
    //
    if (typeof maxi == 'undefined') return mfloor(mini * mrandom()); // range 0..mini - 1
    return mini + mfloor(mrandom() * (maxi - mini)); // range mini .. maxi - 1
  }
  // - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  function removeElement(array, element) {
    let idx = array.indexOf(element);
    if (idx == -1) throw 'Bug ! indexOf -1 in removeElement';
    array.splice(idx, 1);
  } // removeElement

  //------------------------------------------------------------------------
  let animate;

  {
    // scope for animate

    let animState = 0;
    let currCell;

    animate = function (tStamp) {
      let event;
      let grp, neighs, found, tinit;

      event = events.pop();
      if (event && event.event == 'reset') animState = 0;
      if (event && event.event == 'click') animState = 0;
      window.requestAnimationFrame(animate);

      tinit = performance.now();
      do {
        switch (animState) {
          case 0:
            if (startOver()) {
              ++animState;
            }
            break;

          case 1:
            if (particles.length == 0) {
              ++animState;
              break;
            }
            particles.forEach(part => part.move());
            break;

          case 2:
            break;
        } // switch
      } while (animState == 1 && performance.now() - tinit < SPEEDANIM);
    }; // animate
  } // scope for animate

  //------------------------------------------------------------------------

  function Particle(x, y) {
    this.x = x;
    this.y = y;
  }

  Particle.prototype.move = function (x, y) {
    let x0, y0, dx, dy, dist, fx, fy;
    let finished = false;

    x0 = this.x;
    y0 = this.y;

    fx = 0;
    fy = 0;

    // positive charges
    for (let k = 0; k < nbPos; ++k) {
      dx = x0 - arrPos[k].x;
      dy = y0 - arrPos[k].y;
      dist = dx * dx + dy * dy;
      fx += dx / dist / msqrt(dist);
      fy += dy / dist / msqrt(dist);
    }

    // negative charges
    for (let k = 0; k < nbNeg; ++k) {
      dx = arrNeg[k].x - x0;
      dy = arrNeg[k].y - y0;
      dist = dx * dx + dy * dy;
      if (dist < RADIUS * RADIUS) finished = true;
      fx += dx / dist / msqrt(dist);
      fy += dy / dist / msqrt(dist);
    }
    dist = mhypot(fx, fy);
    this.x += (SPEEDPART * fx) / dist;
    this.y += (SPEEDPART * fy) / dist;

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(this.x, this.y);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1;
    ctx.stroke();
    if (finished) removeElement(particles, this);
  }; // Particle.prototype.move

  //------------------------------------------------------------------------

  function createParticles() {
    let part;
    let dir;

    // create particles

    particles = [];
    arrPos.forEach(source => {
      for (let k = 0; k < source.nbPart; ++k) {
        part = new Particle(source.x, source.y);
        particles.push(part);
        dir = (k * m2PI) / source.nbPart;
        part.x += RADIUS * mcos(dir);
        part.y += RADIUS * msin(dir);
        part.color = source.color;
      }
    }); // arrPos.forEach
  }

  //------------------------------------------------------------------------

  function createHexCharges() {
    let hexHeight, hexWidth;
    let x, y;
    let xa, ya, xb, yb, x1, x2;
    let hnbx, hnby, nby, arr1, arr2;
    let charge;
    let cat, nbPart1, nbPart2, nbPart3;
    let dhue, hue1, hue2, hue3;

    hnby = NBREFHEX;
    nby = 2 * hnby + 1;
    hexHeight = (maxy - 20) / nby;
    hexWidth = hexHeight / rac3s2;

    hnbx = mfloor(((maxx - 20) / hexWidth - 1) / 1.5); // obviously !

    ++hnbx;
    ++hnby;

    arrPos = [];
    arrNeg = [];

    for (let kx = 0; kx <= hnbx; ++kx) {
      xa = (0.25 + 0.75 * kx) * hexWidth;
      xb = (0.5 + 0.75 * kx) * hexWidth;
      for (let ky = 0; ky <= hnby; ++ky) {
        ya = ky * hexHeight;
        yb = (ky + 0.5) * hexHeight;
        // create 4 symmetrical points at the same time (except only 2 for ky==0)
        [x1, x2] = [
          [xb, xa],
          [xa, xb]
        ][kx & 1];
        [arr1, arr2] = [
          [arrPos, arrNeg],
          [arrNeg, arrPos]
        ][kx & 1];

        charge = { x: maxx / 2 + x1, y: maxy / 2 + ya };
        arr1.push(charge);

        charge = { x: maxx / 2 - x1, y: maxy / 2 + ya };
        arr2.push(charge);

        charge = { x: maxx / 2 + x2, y: maxy / 2 + yb };
        arr2.push(charge);

        charge = { x: maxx / 2 - x2, y: maxy / 2 + yb };
        arr1.push(charge);

        charge = { x: maxx / 2 + x2, y: maxy / 2 - yb };
        arr2.push(charge);

        charge = { x: maxx / 2 - x2, y: maxy / 2 - yb };
        arr1.push(charge);

        if (ky) {
          charge = { x: maxx / 2 + x1, y: maxy / 2 - ya };
          arr1.push(charge);
          charge = { x: maxx / 2 - x1, y: maxy / 2 - ya };
          arr2.push(charge);
        }
      } // for ky
    } // for kx

    // add color and nbPart (only useful for arrPos)

    nbPart1 = (intAlea(PART_MIN, PART_MAX + 1) | 1) * 3;
    nbPart2 = (intAlea(PART_MIN, PART_MAX + 1) | 1) * 3;
    nbPart3 = (intAlea(PART_MIN, PART_MAX + 1) | 1) * 3;

    hue1 = intAlea(360);
    dhue = intAlea(90, 130);
    hue2 = (hue1 + dhue) % 360;
    hue3 = (hue1 + 360 - dhue) % 360;

    arrPos.forEach(charge => {
      cat = mround((2 * (charge.y - maxy / 2)) / hexHeight) % 3;
      if (cat < 0) cat += 3;
      charge.nbPart = [nbPart1, nbPart2, nbPart3][cat];
      charge.color = `hsl(${[hue1, hue2, hue3][cat]},100%,50%)`;
    });

    nbPos = arrPos.length;
    nbNeg = arrNeg.length;
  } // createHexCharges

  //------------------------------------------------------------------------

  function createCharges() {
    let hnbx, hnby, nbx, nby;
    let x, y, dist, charge;

    let nbPart, nbPart1, nbPart2;
    let hue, hue1, hue2;

    nbPart1 = (intAlea(PART_MIN, PART_MAX + 1) | 1) * 4;
    nbPart2 = (intAlea(PART_MIN, PART_MAX + 1) | 1) * 4;
    hue1 = intAlea(360);
    hue2 = (hue1 + intAlea(90, 270)) % 360;

    if (maxx < maxy) {
      hnbx = NBREF;
      dist = (maxx / 2 - 10) / NBREF;
      hnby = mfloor((maxy / 2 - 10) / dist);
    } else {
      hnby = NBREF;
      dist = (maxy / 2 - 10) / NBREF;
      hnbx = mfloor((maxx / 2 - 10) / dist);
    }
    ++hnbx;
    ++hnby;
    nbx = 2 * hnbx + 1;
    nby = 2 * hnby + 1;

    arrPos = [];
    arrNeg = [];

    for (let ky = 0; ky < nby; ++ky) {
      y = maxy / 2 + (ky - hnby) * dist;
      for (let kx = 0; kx < nbx; ++kx) {
        nbPart = kx & 1 ? nbPart1 : nbPart2;
        hue = kx & 1 ? hue1 : hue2;

        x = maxx / 2 + (kx - hnbx) * dist;
        charge = {
          x: x,
          y: y,
          kx: kx,
          ky: ky,
          nbPart: nbPart,
          color: `hsl(${hue},100%,50%)`
        };
        if ((kx + ky) & 1) {
          arrPos.push(charge);
        } else {
          arrNeg.push(charge);
        }
      } // for kx
    } // for ky

    nbPos = arrPos.length;
    nbNeg = arrNeg.length;
  } // createCharges

  //------------------------------------------------------------------------

  function startOver() {
    // canvas dimensions

    maxx = window.innerWidth;
    maxy = window.innerHeight;

    if (maxx < 100) return false;

    canv.width = maxx;
    canv.height = maxy;
    ctx.lineJoin = 'bevel';
    ctx.lineCap = 'round';

    ctx.fillStyle = intAlea(2) ? '#fff' : '#000';
    ctx.fillRect(0, 0, maxx, maxy);

    if (intAlea(2)) createHexCharges();
    else createCharges();
    createParticles();

    return true;
  } // startOver

  //------------------------------------------------------------------------

  function mouseClick(event) {
    events.push({ event: 'click' });
  } // mouseClick

  //------------------------------------------------------------------------
  //------------------------------------------------------------------------
  // beginning of execution

  {
    canv = document.createElement('canvas');
    canv.style.position = 'absolute';
    document.body.appendChild(canv);
    ctx = canv.getContext('2d');
    canv.setAttribute('title', 'click me');
  } // création CANVAS
  canv.addEventListener('click', mouseClick); // just for initial position
  events = [{ event: 'reset' }];
  requestAnimationFrame(animate);
}); // window load listener

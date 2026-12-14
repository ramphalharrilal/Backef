/* SZARA / Houston sky.
   Uses actual solar position over downtown Houston (29.7604 N, 95.3698 W).
   Day/night follows sunrise/sunset in Houston, regardless of visitor timezone.
   The user's device clock provides the current UTC instant.
   No API calls, location permission, cookies, analytics or storage. */
(() => {
  // Runs early in the homepage head so only the visible skyline is preloaded.

  const rad = Math.PI / 180;
  const HOUSTON_LAT = 29.7604;
  const HOUSTON_LON = -95.3698;

  // Standard approximate solar coordinates (J2000 solar ecliptic formula).
  function sunAltitudeDegrees(date) {
    const d = date.getTime() / 86400000 - 0.5 + 2440588 - 2451545;
    const obliquity = rad * 23.4397;
    const meanAnomaly = rad * (357.5291 + 0.98560028 * d);
    const center = rad * (
      1.9148 * Math.sin(meanAnomaly) +
      .02 * Math.sin(2 * meanAnomaly) +
      .0003 * Math.sin(3 * meanAnomaly)
    );
    const eclipticLongitude = meanAnomaly + center + rad * 102.9372 + Math.PI;
    const declination = Math.asin(
      Math.sin(obliquity) * Math.sin(eclipticLongitude)
    );
    const rightAscension = Math.atan2(
      Math.sin(eclipticLongitude) * Math.cos(obliquity),
      Math.cos(eclipticLongitude)
    );
    const latitude = HOUSTON_LAT * rad;
    const westLongitude = -HOUSTON_LON * rad;
    const siderealTime = rad * (280.16 + 360.9856235 * d) - westLongitude;
    const hourAngle = siderealTime - rightAscension;
    return Math.asin(
      Math.sin(latitude) * Math.sin(declination) +
      Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle)
    ) / rad;
  }

  function currentHoustonScene(date = new Date()) {
    // At -0.833° the apparent sun reaches the horizon with refraction.
    return sunAltitudeDegrees(date) > -0.833 ? 'day' : 'night';
  }

  // Match image resolution to screen size, without upscaling the mobile photograph.
  const compactSkyline = matchMedia('(max-width: 480px)');
  const desktopSkyline = matchMedia('(min-width: 721px)');
  const originals = {day:"https://upload.wikimedia.org/wikipedia/commons/6/62/Downtown_Houston%2C_TX_Skyline_-_2018.jpg",night:"https://upload.wikimedia.org/wikipedia/commons/1/12/Downtown_Houston_Skyline_Night.JPG"};
  function fallbackSrc(scene) {
    return '/assets/houston-'+scene+(compactSkyline.matches?'-960.webp':'-1920.webp');
  }
  function skylineSrc(scene) {return desktopSkyline.matches ? originals[scene] : fallbackSrc(scene);}
  function loadScene(scene) {
    document.querySelectorAll('.sz-photo-' + scene + '[data-src], .sz-photo-' + scene + '[data-skyline-loaded]').forEach(img => {
      const desired=skylineSrc(scene);
      if(img.dataset.skylineRequested===desired)return;
      img.dataset.skylineRequested=desired;
      img.removeAttribute('srcset');
      img.referrerPolicy='no-referrer';
      img.onerror=()=>{
        img.onerror=null;
        const fallback=fallbackSrc(scene);
        if(fallback!==desired)img.src=fallback;
        
      };
      img.src=desired;
      img.dataset.skylineLoaded='true';
      delete img.dataset.src;
    });
  }
  function applyLighting() {
    const scene=currentHoustonScene();
    loadScene(scene);
    if(document.body)document.body.dataset.houstonTime=scene;
  }
  const scene=currentHoustonScene();
  const preload=document.createElement('link');
  preload.rel='preload';preload.as='image';
  preload.href=skylineSrc(scene);
  preload.referrerPolicy='no-referrer';preload.fetchPriority='high';
  document.head.append(preload);
  window.szaraApplyHoustonLighting=applyLighting;
  document.addEventListener('DOMContentLoaded',applyLighting,{once:true});
  addEventListener('pageshow',applyLighting);
  compactSkyline.addEventListener('change',applyLighting);
  desktopSkyline.addEventListener('change',applyLighting);
  setInterval(applyLighting, 60000);
  applyLighting();
})();

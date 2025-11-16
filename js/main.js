/* VibeCanvas — Pastel Background Studio (NO VOICE VERSION) */

const bgInner = document.getElementById('bgInner');
const bgMode = document.getElementById('bgMode');

const color1 = document.getElementById('color1');
const color2 = document.getElementById('color2');
const angle = document.getElementById('angle');
const applyGradient = document.getElementById('applyGradient');
const randomGradientBtn = document.getElementById('randomGradient');

const solidControls = document.getElementById('solidControls');
const gradientControls = document.getElementById('gradientControls');
const imageControls = document.getElementById('imageControls');
const solidColor = document.getElementById('solidColor');
const applySolid = document.getElementById('applySolid');

const uploadBase = document.getElementById('uploadBase');
const uploadOverlay = document.getElementById('uploadOverlay');
const clearImages = document.getElementById('clearImages');

const toggleAnimation = document.getElementById('toggleAnimation');
const downloadBg = document.getElementById('downloadBg');

const saveFav = document.getElementById('saveFav');
const favList = document.getElementById('favList');
const clearFavs = document.getElementById('clearFavs');

const autoInterval = document.getElementById('autoInterval');
const soundToggle = document.getElementById('soundToggle');

const imgBox = document.getElementById('imgBox');
const imgWrap = document.getElementById('imgWrap');
const line = document.getElementById('line');
const baseImg = document.getElementById('baseImg');
const overlayImg = document.getElementById('overlayImg');

let favs = JSON.parse(localStorage.getItem('vibecanvas_favs') || '[]');
let animating = false;
let animationName = null;
let autoTimer = null;

/* -------------------------
   Utility
--------------------------*/
function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }

function rgbToHex(rgb){
    if(rgb.startsWith("#")) return rgb;
    const m = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    const r = Number(m[1]).toString(16).padStart(2,'0');
    const g = Number(m[2]).toString(16).padStart(2,'0');
    const b = Number(m[3]).toString(16).padStart(2,'0');
    return `#${r}${g}${b}`;
}

function randomPastelGradient(){
    function pastel(){
        const r = 200 + Math.floor(Math.random()*55);
        const g = 170 + Math.floor(Math.random()*70);
        const b = 170 + Math.floor(Math.random()*70);
        return `rgb(${r}, ${g}, ${b})`;
    }
    return [pastel(), pastel()];
}

/* -------------------------
   Background Functions
--------------------------*/
function applyGradientBg(c1, c2, ang){
    bgInner.style.background = `linear-gradient(${ang}deg, ${c1}, ${c2})`;
    bgInner.style.backgroundSize = '400% 400%';

    if(!animating) removeDynamicAnimation();
}

function applySolidBg(color){
    bgInner.style.background = color;
    removeDynamicAnimation();
}

function applyImageBg(src){
    bgInner.style.background = `url('${src}') center/cover no-repeat`;
    removeDynamicAnimation();
}

/* -------------------------
   Animation
--------------------------*/
function createDynamicAnimation(c1, c2){
    if(animationName){
        const old = document.getElementById(animationName);
        if(old) old.remove();
    }

    // Generate 2 extra pastel colors
    const [p1, p2] = randomPastelGradient();

    animationName = "anim_" + Date.now();
    const style = document.createElement("style");
    style.id = animationName;

    style.textContent = `
        @keyframes ${animationName} {
            0%   { background: linear-gradient(0deg,   ${c1}, ${c2}); }
            25%  { background: linear-gradient(90deg,  ${c2}, ${p1}); }
            50%  { background: linear-gradient(180deg, ${p1}, ${p2}); }
            75%  { background: linear-gradient(270deg, ${p2}, ${c1}); }
            100% { background: linear-gradient(360deg, ${c1}, ${c2}); }
        }
    `;

    document.head.appendChild(style);
    return animationName;
}

function startAnimation(){
    if(animating) return;

    animating = true;
    const name = createDynamicAnimation(color1.value, color2.value);
    bgInner.style.animation = `${name} 12s ease-in-out infinite`;
    toggleAnimation.textContent = "Stop Animation";
}

function stopAnimation(){
    animating = false;
    removeDynamicAnimation();
    toggleAnimation.textContent = "Start Animation";
}

function removeDynamicAnimation(){
    if(animationName){
        const el = document.getElementById(animationName);
        if(el) el.remove();
    }
    animationName = null;
    bgInner.style.animation = '';
}

/* -------------------------
   Auto Background Change
--------------------------*/
function startAutoChange(sec){
    stopAutoChange();
    if(sec === "off") return;

    autoTimer = setInterval(()=>{
        const [a,b] = randomPastelGradient();
        color1.value = rgbToHex(a);
        color2.value = rgbToHex(b);
        applyGradientBg(color1.value, color2.value, angle.value);
    }, Number(sec)*1000);
}

function stopAutoChange(){
    if(autoTimer){
        clearInterval(autoTimer);
        autoTimer = null;
    }
}

/* -------------------------
   Image Upload (Before/After)
--------------------------*/
uploadBase.addEventListener("change", (e)=>{
    const file = e.target.files[0];
    if(!file) return;
    const r = new FileReader();
    r.onload = () => baseImg.src = r.result;
    r.readAsDataURL(file);
});

uploadOverlay.addEventListener("change", (e)=>{
    const file = e.target.files[0];
    if(!file) return;
    const r = new FileReader();
    r.onload = () => {
        overlayImg.src = r.result;
        imgWrap.style.width = "50%";
        line.style.left = "50%";
    };
    r.readAsDataURL(file);
});

clearImages.addEventListener("click", ()=>{
    baseImg.src = "";
    overlayImg.src = "";
});

/* -------------------------
   Slider Compare Effect
--------------------------*/
let dragging = false;

imgBox.addEventListener("pointerdown", (e)=>{
    dragging = true;
});

window.addEventListener("pointermove", (e)=>{
    if(!dragging) return;

    const rect = imgBox.getBoundingClientRect();
    let pos = clamp(e.clientX - rect.left, 0, rect.width);

    imgWrap.style.width = pos + "px";
    line.style.left = pos + "px";
});

window.addEventListener("pointerup", ()=>{
    dragging = false;
});

/* -------------------------
   Favorites
--------------------------*/
function saveCurrentAsFav(){
    const fav = {
        c1: color1.value,
        c2: color2.value,
        ang: angle.value
    };
    favs.unshift(fav);
    if(favs.length > 12) favs.pop();
    localStorage.setItem('vibecanvas_favs', JSON.stringify(favs));
    renderFavs();
}

function renderFavs(){
    favList.innerHTML = "";
    favs.forEach(f=>{
        const li = document.createElement("li");
        li.className = "fav-item";
        li.style.background = `linear-gradient(90deg, ${f.c1}, ${f.c2})`;
        li.onclick = () => applyGradientBg(f.c1, f.c2, f.ang);
        favList.appendChild(li);
    });
}
renderFavs();

/* -------------------------
   Download PNG
--------------------------*/
function downloadBackgroundPNG(){
    const rect = bgInner.getBoundingClientRect();
    const canvas = document.createElement("canvas");
    canvas.width = rect.width;
    canvas.height = rect.height;
    const ctx = canvas.getContext("2d");

    const grd = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grd.addColorStop(0, color1.value);
    grd.addColorStop(1, color2.value);

    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const link = document.createElement("a");
    link.download = "background.png";
    link.href = canvas.toDataURL();
    link.click();
}

/* -------------------------
   Mode Switching
--------------------------*/
function showControls(mode){
    gradientControls.style.display = mode==="gradient" ? "flex" : "none";
    solidControls.style.display = mode==="solid" ? "flex" : "none";
    imageControls.style.display = mode==="image" ? "flex" : "none";
}

bgMode.addEventListener("change", ()=>{
    showControls(bgMode.value);
});

/* -------------------------
   Events
--------------------------*/
applyGradient.onclick = () => applyGradientBg(color1.value, color2.value, angle.value);

randomGradientBtn.onclick = ()=>{
    const [a,b] = randomPastelGradient();
    color1.value = rgbToHex(a);
    color2.value = rgbToHex(b);
    applyGradientBg(color1.value, color2.value, angle.value);
};

applySolid.onclick = ()=> applySolidBg(solidColor.value);

toggleAnimation.onclick = ()=> animating ? stopAnimation() : startAnimation();

downloadBg.onclick = downloadBackgroundPNG;

saveFav.onclick = saveCurrentAsFav;
clearFavs.onclick = ()=>{
    favs = [];
    localStorage.setItem('vibecanvas_favs', "[]");
    renderFavs();
};

autoInterval.addEventListener("change", ()=>{
    startAutoChange(autoInterval.value);
});

/* -------------------------
   Initial Load
--------------------------*/
applyGradientBg(color1.value, color2.value, angle.value);
showControls("gradient");

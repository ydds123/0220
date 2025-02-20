// By Roni Kaufman
// https://ronikaufman.github.io

const N_ANIM = 200; // how long the whole animation lasts
const N_TRANSITION = N_ANIM/2; // how long a transition of 1 element lasts
const N_WAIT = 100; // how long the wait is between 2 animation phases
const N_FRAMES = 2*(N_ANIM+N_WAIT); // how long the whole loop lasts

const N_FRAMES_PATTERN = N_FRAMES/3; // how long the pattern animation loop is (the waves)

let rStep = 5;
let rMin = rStep*15;
let nSteps = 25;
let nDivs = 120;
let rotationSpeed = 1;

let dots = [];

// 获取控制元素
const sizeControl = document.getElementById('sizeControl');
const speedControl = document.getElementById('speedControl');

// 添加事件监听器
sizeControl.addEventListener('input', function() {
    rStep = parseFloat(this.value);
    rMin = rStep*15;
    dots = [];
    setup();
});

speedControl.addEventListener('input', function() {
    rotationSpeed = parseFloat(this.value);
});

function setup() {
	createCanvas(550, 550);
	noStroke();
	
	let j0 = 0;
	for (let i = 0; i < nSteps; i++) {
		let r = rMin + i*rStep;
		let d1 = 2*rStep;
		let d2 = 2*r*sin(TAU/nDivs);
		let d3 = sqrt(sq(r-(r+rStep)*cos(TAU/nDivs)) + sq((r+rStep)*sin(TAU/nDivs)));
		let d4 = sqrt(sq(r-(r-rStep)*cos(TAU/nDivs)) + sq((r-rStep)*sin(TAU/nDivs)));
		let dMin = 2, dMax = min([d1, d2, d3, d4])*3/4;
		for (let j = j0; j < nDivs; j += 2) {
			let theta = j*TAU/nDivs;
			let x = width/2 + r*cos(theta), y = height/2 + r*sin(theta);
			dots.push({x: x, y: y, r: r, theta: theta, dMin: dMin, dMax: dMax});
		}
		j0 = 1-j0;
	}
}

function draw() {
	background(5);
	fill(250);
	let animBlock = (N_ANIM-N_TRANSITION)/(dots.length-1);
	
	for (let i = 0; i < dots.length; i++) {
		let t;
		let frameInCycle = frameCount%N_FRAMES;
		if (frameInCycle < N_WAIT) t = 0;
		else if (frameInCycle < N_WAIT + N_ANIM) {
			let startTransition = i*animBlock;
			let endTransition = startTransition + N_TRANSITION;
			let f = frameInCycle-N_WAIT;
			if (f < startTransition) t = 0;
			else if (f < endTransition) t = ((f-startTransition)/N_TRANSITION);
			else t = 1;
		} else if (frameInCycle < 2*N_WAIT + N_ANIM) t = 1;
		else {
			let startTransition = (dots.length-i-1)*animBlock;
			let endTransition = startTransition + N_TRANSITION;
			let f = frameInCycle-2*N_WAIT-N_ANIM;
			if (f < startTransition) t = 1;
			else if (f < endTransition) t = 1-((f-startTransition)/N_TRANSITION);
			else t = 0;
		}
		
		let {x, y, r, theta, dMin, dMax} = dots[i];
		let tPattern = (frameCount*rotationSpeed%N_FRAMES_PATTERN)/N_FRAMES_PATTERN;
		let val1 = (sin(TAU*tPattern - r/18 - 2*theta)+1)/2;
		let val2 = (sin(TAU*tPattern + r/18 - 2*theta)+1)/2;
		let val = lerp(val1, val2, t);
		val *= 1-sq(2*(r-rMin)/(rStep*nSteps)-1); // make it smaller when closer to the borders
		let d = map(val, 0, 1, dMin, dMax);
		circle(x, y, d);
	}
}
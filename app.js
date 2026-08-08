/**
 * Sheep Counter - Web PoC Application
 * Uses TensorFlow.js COCO-SSD for detection and custom tracker for counting
 */

class SheepCounterApp {
    constructor() {
        this.video = document.getElementById('video');
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.countDisplay = document.getElementById('sheepCount');
        this.fpsDisplay = document.getElementById('fps');
        this.detectedDisplay = document.getElementById('detected');
        this.trackedDisplay = document.getElementById('tracked');
        this.statusDisplay = document.getElementById('status');
        this.countingLine = document.getElementById('countingLine');
        this.lineLabel = document.getElementById('lineLabel');

        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');

        this.confidenceSlider = document.getElementById('confidenceThreshold');
        this.linePositionSlider = document.getElementById('linePosition');
        this.showBoxesCheckbox = document.getElementById('showBoxes');
        this.showTrailsCheckbox = document.getElementById('showTrails');

        this.model = null;
        this.tracker = new SheepTracker();
        this.isRunning = false;
        this.isPaused = false;
        this.lastFrameTime = 0;
        this.frameCount = 0;
        this.fps = 0;
        this.confidenceThreshold = 0.5;
        this.showBoxes = true;
        this.showTrails = true;

        this.colors = [
            '#00ff88', '#00d4ff', '#ff6b6b', '#feca57', '#48dbfb',
            '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43'
        ];

        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadModel();
    }

    bindEvents() {
        this.startBtn.addEventListener('click', () => this.startCamera());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.resetBtn.addEventListener('click', () => this.resetCount());

        this.confidenceSlider.addEventListener('input', (e) => {
            this.confidenceThreshold = parseFloat(e.target.value);
            document.getElementById('confValue').textContent = this.confidenceThreshold.toFixed(2);
        });

        this.linePositionSlider.addEventListener('input', (e) => {
            const position = parseInt(e.target.value);
            document.getElementById('lineValue').textContent = position;
            this.updateLinePosition(position / 100);
        });

        this.showBoxesCheckbox.addEventListener('change', (e) => {
            this.showBoxes = e.target.checked;
        });

        this.showTrailsCheckbox.addEventListener('change', (e) => {
            this.showTrails = e.target.checked;
        });

        document.getElementById('lowLightMode').addEventListener('change', (e) => {
            this.video.classList.toggle('low-light-mode', e.target.checked);
        });
    }

    updateLinePosition(position) {
        this.tracker.setLinePosition(position);
        this.countingLine.style.top = `${position * 100}%`;
        this.lineLabel.style.top = `calc(${position * 100}% - 25px)`;
    }

    async loadModel() {
        try {
            this.setStatus('Loading COCO-SSD model...', 'loading');
            this.model = await cocoSsd.load({
                base: 'lite_mobilenet_v2'
            });
            this.setStatus('Model loaded! Click "Start Camera" to begin.', 'success');
            this.startBtn.disabled = false;
        } catch (error) {
            this.setStatus(`Error loading model: ${error.message}`, 'error');
            console.error('Model loading error:', error);
        }
    }

    async startCamera() {
        try {
            this.setStatus('Requesting camera access...', 'loading');
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });

            this.video.srcObject = stream;
            await this.video.play();

            this.canvas.width = this.video.videoWidth;
            this.canvas.height = this.video.videoHeight;

            this.isRunning = true;
            this.isPaused = false;
            this.startBtn.disabled = true;
            this.pauseBtn.disabled = false;
            this.pauseBtn.textContent = 'Pause';

            this.setStatus('Running - detecting sheep...', 'success');
            this.detectFrame();
        } catch (error) {
            this.setStatus(`Camera error: ${error.message}`, 'error');
            console.error('Camera error:', error);
        }
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        this.pauseBtn.textContent = this.isPaused ? 'Resume' : 'Pause';
        this.setStatus(this.isPaused ? 'Paused' : 'Running - detecting sheep...', 'success');

        if (!this.isPaused) {
            this.detectFrame();
        }
    }

    resetCount() {
        this.tracker.reset();
        this.countDisplay.textContent = '0';
        this.animateCounterPulse();
    }

    async detectFrame() {
        if (!this.isRunning || this.isPaused) return;

        const startTime = performance.now();

        try {
            const predictions = await this.model.detect(this.video);

            const sheepDetections = predictions.filter(
                p => p.class === 'sheep' && p.score >= this.confidenceThreshold
            );

            const { tracked, crossingEvents } = this.tracker.update(
                sheepDetections,
                this.canvas.height
            );

            this.drawDetections(tracked, sheepDetections);

            if (crossingEvents.length > 0) {
                this.countDisplay.textContent = this.tracker.getTotalCount();
                this.animateCounterPulse();
                crossingEvents.forEach(e => this.showCrossingAnimation(e));
            }

            this.detectedDisplay.textContent = sheepDetections.length;
            this.trackedDisplay.textContent = tracked.size;

            this.frameCount++;
            const elapsed = performance.now() - this.lastFrameTime;
            if (elapsed >= 1000) {
                this.fps = Math.round((this.frameCount * 1000) / elapsed);
                this.fpsDisplay.textContent = this.fps;
                this.frameCount = 0;
                this.lastFrameTime = performance.now();
            }
        } catch (error) {
            console.error('Detection error:', error);
        }

        requestAnimationFrame(() => this.detectFrame());
    }

    drawDetections(tracked, detections) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.showTrails) {
            this.drawTrails();
        }

        const lineY = this.canvas.height * this.tracker.linePosition;
        this.ctx.beginPath();
        this.ctx.strokeStyle = 'rgba(255, 0, 102, 0.3)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([10, 10]);
        this.ctx.moveTo(0, lineY);
        this.ctx.lineTo(this.canvas.width, lineY);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        if (!this.showBoxes) return;

        let colorIndex = 0;
        for (const [id, obj] of tracked) {
            const color = this.colors[id % this.colors.length];
            const [x, y, width, height] = obj.bbox;

            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(x, y, width, height);

            this.ctx.fillStyle = color;
            const labelText = `#${id} (${(obj.confidence * 100).toFixed(0)}%)`;
            const labelWidth = this.ctx.measureText(labelText).width + 10;
            this.ctx.fillRect(x, y - 25, labelWidth, 22);

            this.ctx.fillStyle = '#000';
            this.ctx.font = 'bold 14px Arial';
            this.ctx.fillText(labelText, x + 5, y - 8);

            this.ctx.beginPath();
            this.ctx.arc(obj.centroid.x, obj.centroid.y, 5, 0, Math.PI * 2);
            this.ctx.fillStyle = color;
            this.ctx.fill();

            colorIndex++;
        }
    }

    drawTrails() {
        const trails = this.tracker.getTrails();

        for (const [id, trail] of trails) {
            if (trail.length < 2) continue;

            const color = this.colors[id % this.colors.length];

            this.ctx.beginPath();
            this.ctx.moveTo(trail[0].x, trail[0].y);

            for (let i = 1; i < trail.length; i++) {
                this.ctx.lineTo(trail[i].x, trail[i].y);
            }

            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 2;
            this.ctx.globalAlpha = 0.6;
            this.ctx.stroke();
            this.ctx.globalAlpha = 1;
        }
    }

    animateCounterPulse() {
        this.countDisplay.style.transform = 'scale(1.2)';
        this.countDisplay.style.transition = 'transform 0.1s ease-out';
        setTimeout(() => {
            this.countDisplay.style.transform = 'scale(1)';
        }, 100);
    }

    showCrossingAnimation(event) {
        const container = document.querySelector('.video-container');
        const flash = document.createElement('div');
        flash.style.cssText = `
            position: absolute;
            left: 0;
            right: 0;
            top: ${this.tracker.linePosition * 100}%;
            height: 4px;
            background: #00ff88;
            box-shadow: 0 0 30px #00ff88;
            z-index: 20;
            animation: flash 0.3s ease-out forwards;
        `;
        container.appendChild(flash);
        setTimeout(() => flash.remove(), 300);
    }

    setStatus(message, type = '') {
        this.statusDisplay.textContent = message;
        this.statusDisplay.className = 'status';
        if (type) {
            this.statusDisplay.classList.add(type);
        }
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes flash {
        0% { opacity: 1; transform: scaleY(1); }
        100% { opacity: 0; transform: scaleY(3); }
    }
`;
document.head.appendChild(style);

document.addEventListener('DOMContentLoaded', () => {
    window.app = new SheepCounterApp();
});

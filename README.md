# Sheep Counter - Web Proof of Concept

Real-time sheep detection and counting using TensorFlow.js and COCO-SSD model.

## Quick Start

### Option 1: Python Server (Recommended)

```bash
cd c:\project\shpcntr
python server.py
```

Open browser: **http://localhost:8443**

### Option 2: VS Code Live Server

1. Install "Live Server" extension in VS Code
2. Right-click `index.html` → "Open with Live Server"

### Option 3: Any Static Server

```bash
# Using Node.js
npx serve .

# Using Python built-in
python -m http.server 8080
```

## How It Works

1. **Detection**: Uses COCO-SSD model (pre-trained, includes "sheep" class)
2. **Tracking**: Custom centroid-based tracker assigns unique IDs to each sheep
3. **Counting**: When a tracked sheep crosses the counting line, counter increments

## Features

- Real-time webcam detection
- Configurable confidence threshold
- Adjustable counting line position
- Visual bounding boxes and movement trails
- FPS and detection statistics

## Testing Without Sheep

Since you may not have live sheep available:

1. **Use a video file**: Point camera at a video of sheep on another screen
2. **YouTube videos**: Search "sheep walking" or "sheep herd" 
3. **Test with other COCO objects**: The model detects 80 classes including:
   - person, dog, cat, horse, cow, bird
   - car, bicycle, bus, truck
   - chair, couch, bed, etc.

## Model Information

- **Model**: COCO-SSD (MobileNet V2 base)
- **Classes**: 80 objects from COCO dataset
- **Sheep class**: Yes, "sheep" is class #18 in COCO

### Detection Performance

| Device Type | Expected FPS |
|-------------|--------------|
| Modern Desktop | 20-30 |
| Laptop | 10-20 |
| Mobile Browser | 5-15 |

## Limitations of This PoC

1. **Generic model**: COCO-SSD wasn't specifically trained for sheep counting
2. **No occlusion handling**: Overlapping sheep may be counted as one
3. **Browser performance**: Slower than native mobile app
4. **Lighting sensitivity**: Works best in good lighting conditions

## Next Steps for Production

1. **Train custom YOLOv8 model** on sheep-specific dataset
2. **Implement ByteTrack/DeepSORT** for better tracking
3. **Port to Flutter** with TensorFlow Lite for mobile
4. **Add offline support** with service workers

## File Structure

```
shpcntr/
├── index.html      # Main HTML page
├── styles.css      # UI styling
├── app.js          # Main application logic
├── tracker.js      # Object tracking algorithm
├── server.py       # Python development server
└── README.md       # This file
```

## Browser Compatibility

- Chrome/Edge: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Works (may need camera permission)
- Mobile browsers: ✅ Works but slower

## Troubleshooting

### Camera not working
- Ensure you're using HTTPS or localhost
- Check browser camera permissions
- Try a different browser

### Model not loading
- Check internet connection (model downloads from CDN)
- Look for errors in browser console (F12)

### Low FPS
- Reduce browser window size
- Close other tabs
- Use desktop instead of mobile

## License

MIT - For proof of concept purposes

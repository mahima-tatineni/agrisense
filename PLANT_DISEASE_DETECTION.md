# Plant Disease Detection Feature

## Overview
The Crops Screen now includes a plant disease detection feature that allows farmers to take photos of their crops and get instant AI-powered disease diagnosis.

## Features
- **Camera Integration**: Take photos directly from the app or choose from gallery
- **Real-time Detection**: Upload images to the PyTorch model for instant analysis
- **Visual Results**: See the detected disease with confidence scores
- **Health Status**: Get clear indicators if the crop is healthy or diseased

## How It Works

### Frontend (React Native)
1. **Camera Button**: A floating camera icon appears in the top-right of the Crops Screen
2. **Image Capture**: Users can either:
   - Take a photo with the camera
   - Select an existing image from their gallery
3. **Upload**: The image is sent to the backend as multipart/form-data
4. **Results Display**: A modal shows:
   - The captured image
   - Disease prediction
   - Confidence percentage
   - Visual confidence bar
   - Health status banner with recommendations

### Backend (Flask + PyTorch)
1. **Model**: ResNet9 architecture trained on plant disease dataset
2. **Endpoint**: `POST /predict`
3. **Processing**:
   - Receives image file
   - Resizes to 256x256
   - Normalizes using ImageNet stats
   - Runs through ResNet9 model
   - Returns prediction and confidence

## Setup Instructions

### 1. Install PyTorch Dependencies
```bash
pip install -r requirements_plant.txt
```

### 2. Ensure Model File Exists
Make sure `model.pth` is in the root directory with the trained weights.

### 3. Update Class Names
In `app.py`, update the `CLASS_NAMES` array to match your trained model:
```python
CLASS_NAMES = [
    "Disease_A",      # Replace with actual disease names
    "Disease_B",
    "Disease_C",
    "Disease_D",
    "Healthy"
]
```

### 4. Test the Endpoint
```bash
curl -X POST -F "image=@test_plant.jpg" http://localhost:5000/predict
```

Expected response:
```json
{
  "prediction": "Healthy",
  "confidence": 0.9523
}
```

## Mobile App Usage

1. Open the **Crops Screen**
2. Tap the **camera icon** in the top-right corner
3. Choose **Take Photo** or **Choose from Gallery**
4. Take/select a clear photo of the crop leaf or plant
5. Wait for analysis (usually 1-2 seconds)
6. View the results in the modal:
   - Disease name
   - Confidence percentage
   - Health recommendations

## Model Architecture

The ResNet9 model consists of:
- 4 convolutional blocks with batch normalization
- 2 residual connections
- MaxPooling layers for downsampling
- Final classifier layer

Input: 256x256 RGB image
Output: 5 classes (4 diseases + healthy)

## Customization

### Adding More Disease Classes
1. Retrain the model with additional classes
2. Update `NUM_CLASSES` in `app.py`
3. Update `CLASS_NAMES` array
4. Replace `model.pth` with new weights

### Improving Accuracy
- Use a larger model (ResNet18, ResNet50)
- Train on more diverse dataset
- Add data augmentation
- Fine-tune on specific crop types

## Troubleshooting

### "Failed to analyze the image"
- Ensure the Flask server is running
- Check that `model.pth` exists
- Verify PyTorch is installed correctly
- Check server logs for errors

### Low Confidence Scores
- Ensure good lighting when taking photos
- Focus on diseased areas
- Avoid blurry images
- Retrain model with more data

### Permission Errors
- Grant camera permissions in device settings
- Grant photo library permissions
- Restart the app after granting permissions

## API Reference

### POST /predict
Detect plant disease from an image.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: `image` (file)

**Response:**
```json
{
  "prediction": "Disease_A",
  "confidence": 0.8542
}
```

**Error Response:**
```json
{
  "error": "No image provided"
}
```

## Future Enhancements
- [ ] Add treatment recommendations for each disease
- [ ] Store detection history
- [ ] Support multiple crop types
- [ ] Add severity levels (mild, moderate, severe)
- [ ] Integrate with expert consultation
- [ ] Offline model support
- [ ] Batch image processing

# ImageMatch AI – Intelligent Duplicate Image Detection System

<p align="center">
  <strong>Detect. Compare. Organize. Optimize.</strong>
</p>

<p align="center">
  An intelligent, privacy-focused image analysis application that identifies exact duplicate and visually similar images using advanced hashing techniques.
</p>

<p align="center">
  ![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
  ![Vite](https://img.shields.io/badge/Vite-Build%20Tool-646CFF?logo=vite)
  ![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript)
  ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-Styling-06B6D4?logo=tailwindcss)
  ![Vercel](https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel)
</p>

---

## 📌 Table of Contents

- [About the Project](#-about-the-project)
- [Problem Statement](#-problem-statement)
- [Project Objectives](#-project-objectives)
- [Key Features](#-key-features)
- [How It Works](#-how-it-works)
- [Algorithms Used](#-algorithms-used)
- [System Architecture](#-system-architecture)
- [Real-World Applications](#-real-world-applications)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Installation and Setup](#-installation-and-setup)
- [How to Use](#-how-to-use)
- [Privacy and Security](#-privacy-and-security)
- [Limitations](#-limitations)
- [Future Enhancements](#-future-enhancements)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

---

## 📖 About the Project

**ImageMatch AI** is a browser-based intelligent duplicate image detection and comparison system designed to identify identical and visually similar images within a collection.

Managing large image collections can become difficult when multiple copies of the same image or slightly modified versions are stored in different locations. Manually identifying these images takes time and can lead to unnecessary storage consumption.

ImageMatch AI addresses this problem using image hashing and similarity analysis techniques.

The application combines **SHA-256 Hashing, Perceptual Hashing (pHash), and Difference Hashing (dHash)** to analyze image files, calculate similarity scores, and group matching images.

Unlike traditional file comparison tools that rely mainly on filenames or file sizes, ImageMatch AI analyzes image content to identify duplicates and visually similar versions.

All image analysis is designed to run directly in the user's browser, without requiring an application backend or database.

---

## 🎯 Problem Statement

With the increasing use of digital photography, social media, graphic design, and online content creation, users frequently accumulate large collections of images.

These collections often contain:

- Multiple copies of identical images.
- Resized versions of existing images.
- Compressed images with different file sizes.
- Slightly edited versions of the same photograph.
- Repeated product images and design assets.
- Unorganized image collections occupying unnecessary storage.

Traditional file management systems cannot reliably identify visually similar images when their filenames, formats, or file sizes differ.

Therefore, an efficient image analysis system is needed to detect exact duplicates and visually similar images automatically.

---

## 🎯 Project Objectives

The primary objectives of ImageMatch AI are:

1. Detect exact duplicate images using cryptographic hashing.
2. Identify visually similar images using perceptual hashing techniques.
3. Calculate image similarity percentages.
4. Group duplicate and similar images for easier identification.
5. Provide side-by-side image comparison.
6. Display image metadata, including dimensions, format, and file size.
7. Generate downloadable image analysis reports.
8. Help users organize image collections and identify unnecessary copies.
9. Maintain user privacy through browser-based image processing.
10. Provide a responsive and user-friendly interface.

---

## ✨ Key Features

### 1. Multiple Image Upload

- Upload multiple images for analysis.
- Support common image formats such as JPG, JPEG, PNG, and WebP.
- Display image previews before scanning.
- Handle invalid and unsupported files gracefully.

### 2. Exact Duplicate Detection

Uses SHA-256 hashing to identify identical image files.

Even when two identical files have different filenames, their file-content hashes can match.

### 3. Visually Similar Image Detection

Uses perceptual hashing techniques to identify images that look similar even when their file representations differ.

The system can help detect:

- Resized images.
- Compressed images.
- Slightly modified images.
- Similar visual versions of the same photograph.

Detection depends on the degree of visual modification.

### 4. Image Similarity Percentage

Calculates a similarity score using the Hamming distance between perceptual hashes.

This allows users to understand how closely two images match according to their hash representations.

### 5. Smart Duplicate Grouping

Organizes matching images into groups so users can quickly identify duplicate and similar image collections.

### 6. Side-by-Side Image Comparison

Allows users to compare two images visually and inspect their differences.

### 7. Image Metadata Analysis

Displays useful information such as:

- File name.
- File size.
- Image dimensions.
- Image format.
- Image preview.

### 8. Search, Filter and Sort

Helps users navigate scan results using available filtering, searching, and sorting options.

### 9. PDF Report Generation

Generates a downloadable report containing image analysis results and duplicate detection information.

### 10. Scan History

Provides access to previously saved scan summaries where the local history feature is enabled.

### 11. Privacy-Focused Processing

Images are processed locally in the browser rather than being uploaded to a remote application server.

---

## ⚙️ How It Works

ImageMatch AI follows a structured image analysis workflow.

**Step 1 – Image Upload**

Users select multiple images from their local device.

**Step 2 – Image Processing**

The application reads image files and extracts the information required for comparison.

**Step 3 – SHA-256 Hash Generation**

The application generates cryptographic hashes from the original image file bytes to identify exact duplicates.

**Step 4 – Perceptual Hash Generation**

The system processes images to generate perceptual hashes that represent their visual characteristics.

**Step 5 – Difference Hash Generation**

The system generates difference hashes by comparing neighboring grayscale pixel values.

**Step 6 – Similarity Calculation**

The application compares generated hashes using Hamming distance and calculates similarity percentages.

**Step 7 – Duplicate Grouping**

Matching images are organized into groups based on the configured detection thresholds.

**Step 8 – Results and Comparison**

Users can view image matches, compare images, inspect metadata, and generate reports.

---

## 🧠 Algorithms Used

### 1. SHA-256 Hashing

SHA-256 is a cryptographic hashing algorithm that produces a 256-bit hash value from input data.

**Purpose:** Exact duplicate detection.

When two files contain identical bytes, their SHA-256 hashes will match.

### 2. Perceptual Hashing (pHash)

Perceptual hashing generates a compact representation of an image based on its visual characteristics.

A typical pHash implementation uses:

- Image resizing.
- Grayscale conversion.
- Discrete Cosine Transform (DCT).
- Frequency component analysis.
- Binary hash generation.

**Purpose:** Detect visually similar images even when their file sizes or dimensions differ.

### 3. Difference Hashing (dHash)

Difference hashing analyzes changes in brightness between neighboring pixels.

A typical 64-bit dHash implementation:

1. Resizes an image to 9 × 8 pixels.
2. Converts the image to grayscale.
3. Compares adjacent pixel intensities.
4. Generates a binary hash from the comparisons.

**Purpose:** Compare basic visual structures between images.

### 4. Hamming Distance

Hamming distance measures the number of different bit positions between two binary hashes of equal length.

For a 64-bit perceptual hash:

**Similarity Formula:**

`Similarity (%) = (1 - Hamming Distance / 64) × 100`

A smaller Hamming distance indicates a closer hash match.

**Important:** A similarity percentage is a hash-based comparison score, not proof that two images depict the same subject. Results depend on image processing and the chosen threshold.

---

## 🏗️ System Architecture

ImageMatch AI follows a client-side processing architecture.

```text
                  USER
                    |
                    v
          IMAGE UPLOAD INTERFACE
                    |
                    v
              IMAGE LOADER
                    |
                    v
            IMAGE PROCESSING
                    |
             +------+------+ 
             |      |      |
             v      v      v
          SHA-256  pHash  dHash
             |      |      |
             +------+------+ 
                    |
                    v
             HAMMING DISTANCE
                    |
                    v
           SIMILARITY ANALYSIS
                    |
                    v
            DUPLICATE GROUPING
                    |
             +------+------+ 
             |      |      |
             v      v      v
          RESULTS COMPARE REPORT
             |      |      |
             +------+------+ 
                    |
                    v
               USER INTERFACE
```

**Architecture Highlights:**

- Client-side image processing.
- No application backend required.
- No database connection required.
- Browser APIs for image handling.
- Local storage for supported preferences and scan summaries.

---

## 🌍 Real-World Applications

| Application | Use Case |
|---|---|
| Personal Photo Management | Identify repeated photographs |
| Photography Studios | Organize large image collections |
| E-commerce | Identify repeated product images |
| Graphic Design | Find duplicate design assets |
| Education | Organize academic image collections |
| Content Creation | Manage downloaded images |
| Digital Investigation | Assist in identifying repeated visual evidence |
| Business Operations | Reduce unnecessary image duplication |

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | User interface development |
| Vite | Development server and build tool |
| JavaScript (ES6+) | Application logic |
| Tailwind CSS | Responsive styling |
| HTML5 Canvas | Image processing |
| Web Crypto API | SHA-256 hash generation |
| Browser File API | Local image file access |
| LocalStorage | Small local preferences and history summaries |
| jsPDF | PDF report generation, if included |
| Vercel | Application deployment |
| Git and GitHub | Version control and source management |

---

## 📂 Project Structure

The project follows a modular React application structure.

```text
ImageMatch-AI/
│
├── public/
│   ├── images/
│   └── favicon.ico
│
├── src/
│   ├── components/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── uploader/
│   │   ├── scanner/
│   │   ├── comparison/
│   │   ├── results/
│   │   ├── reports/
│   │   └── common/
│   │
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Scanner.jsx
│   │   ├── Results.jsx
│   │   ├── Comparison.jsx
│   │   ├── History.jsx
│   │   ├── Settings.jsx
│   │   └── About.jsx
│   │
│   ├── services/
│   │   ├── imageLoader.js
│   │   ├── sha256.js
│   │   ├── perceptualHash.js
│   │   ├── differenceHash.js
│   │   ├── similarityEngine.js
│   │   ├── comparisonEngine.js
│   │   ├── reportGenerator.js
│   │   └── historyService.js
│   │
│   ├── workers/
│   │   └── imageProcessingWorker.js
│   │
│   ├── hooks/
│   ├── utils/
│   ├── constants/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── .gitignore
└── README.md
```

*Note: The actual file and folder structure may vary depending on the final implementation.*

---

## 💻 Installation and Setup

Follow these steps to run ImageMatch AI locally.

### Prerequisites

Make sure you have installed:

- Node.js (LTS version recommended).
- npm.
- Git.
- A modern web browser.

### Step 1 – Clone the Repository

```bash
git clone https://github.com/YOUR_GITHUB_USERNAME/ImageMatch-AI.git
```

### Step 2 – Navigate to the Project Directory

```bash
cd ImageMatch-AI
```

### Step 3 – Install Dependencies

```bash
npm install
```

### Step 4 – Start the Development Server

```bash
npm run dev
```

### Step 5 – Open the Application

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

### Step 6 – Create a Production Build

```bash
npm run build
```

### Step 7 – Preview the Production Build

```bash
npm run preview
```

---

## 🚀 How to Use

1. Open the ImageMatch AI application.
2. Navigate to the Image Scanner section.
3. Upload multiple images from your device.
4. Start the scanning process.
5. Wait for the image analysis to finish.
6. View exact duplicate and visually similar image groups.
7. Open the comparison section to inspect matching images.
8. Review image metadata and similarity percentages.
9. Generate and download the PDF analysis report if available.
10. Review the scan history if the history feature is enabled.

**Note:** Review duplicate groups carefully before deleting any files. The application identifies potential matches; the user makes the final decision.

---

## 🔐 Privacy and Security

Privacy is an important part of ImageMatch AI.

The application is designed around browser-based image processing.

- Images are read and analyzed locally in the browser.
- No application backend is required.
- No database connection is required.
- No image upload to a remote application server is needed for scanning.
- Browser-local storage is used only for supported small data such as preferences and scan summaries.
- Image object URLs should be released after use to avoid unnecessary memory consumption.

**Privacy Note:** Hosting providers, external libraries, or analytics integrations may have their own data practices. Avoid adding third-party services that transmit private image data without clearly informing users.

---

## ⚠️ Limitations

- Similarity detection depends on image processing and comparison thresholds.
- Major cropping, rotation, perspective changes, or heavy editing may reduce detection accuracy.
- Visually similar images are not necessarily identical.
- Hash-based similarity does not understand image meaning or semantic content.
- Very large image collections may require more processing time and browser memory.
- Browser capabilities and available device resources can affect performance.
- The system should not be treated as a replacement for professional digital forensic verification.

---

## 🔮 Future Enhancements

Possible future improvements include:

- AI-based semantic image similarity detection.
- Advanced image comparison using deep learning models.
- Improved detection of cropped and rotated images.
- Drag-and-drop folder scanning.
- Additional image format support.
- Advanced similarity threshold controls.
- More detailed storage optimization reports.
- Batch image export and organization.
- Enhanced performance for very large image collections.
- Optional offline Progressive Web App (PWA) support.

---

## 🌐 Deployment

ImageMatch AI can be deployed using **Vercel**.

### Deployment Steps

1. Push the project source code to GitHub.
2. Sign in to [Vercel](https://vercel.com/).
3. Select **Add New → Project**.
4. Import the ImageMatch AI GitHub repository.
5. Select the appropriate project root directory.
6. Choose Vite as the framework preset if it is not detected automatically.
7. Confirm the build command:

```bash
npm run build
```

8. Confirm the output directory:

```text
dist
```

9. Click Deploy.
10. Open the generated deployment URL and verify the application.

**Hosting:** Vercel Hobby plan, subject to its current usage limits and terms.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

To contribute:

1. Fork this repository.
2. Create a new feature branch.
3. Make your changes.
4. Test the application.
5. Commit your changes.
6. Submit a Pull Request.

```bash
git checkout -b feature/your-feature
git add .
git commit -m "Add your feature"
git push origin feature/your-feature
```

---

## 📄 License

This project is intended for educational and development purposes.

If you want others to reuse, modify, and distribute your code, consider adding an open-source license such as the MIT License. Add a `LICENSE` file to the repository before claiming that the project is MIT-licensed.

---

<p align="center">
  <strong>ImageMatch AI</strong>
  <br/>
  Making Digital Image Management Smarter, Simpler, and More Efficient.
</p>

<p align="center">
  ⭐ If you find this project useful, consider giving the repository a star!
</p>
# Combined Footing Design Calculator

A React-based web application for designing combined footings for two equal columns. This tool provides step-by-step calculations and visual diagrams for structural engineering analysis.

## Features

- **Interactive Input Form**: Easy-to-use interface for entering structural parameters
- **Step-by-Step Calculations**: Detailed breakdown of the design process
- **Visual Diagrams**: SVG-based charts showing:
  - Contact pressure distribution
  - Settlement analysis
  - Bending moment diagrams
  - Shear force diagrams
- **LaTeX Formula Rendering**: Mathematical formulas displayed with KaTeX
- **Thai Language Support**: Interface in Thai for local engineering practice
- **Responsive Design**: Works on desktop and mobile devices

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone or download this repository
2. Navigate to the project directory
3. Install dependencies:

```bash
npm install
```

### Running the Application

```bash
npm start
```

The application will open in your browser at `http://localhost:3000`.

### Building for Production

```bash
npm run build
```

## Technical Details

### Input Parameters

- **P**: Column load (kN)
- **colDim**: Column dimension (m)
- **A**: Footing length (m)
- **B**: Footing width (m)
- **Df**: Foundation depth (m)
- **gamma_a**: Average unit weight (kN/m³)
- **q_all**: Allowable soil pressure (kN/m²)
- **ks**: Modulus of subgrade reaction (kN/m³)
- **Eb**: Young's modulus of concrete (kN/m²)
- **d**: Footing thickness (m)

### Calculation Steps

1. **Footing Dimensions**: Determines required footing area based on load and soil pressure
2. **Combined Footing Analysis**: Calculates contact pressures and settlements
3. **Diagram Generation**: Creates visual representations of forces and moments

### Technology Stack

- **React**: Frontend framework
- **Tailwind CSS**: Styling and layout
- **KaTeX**: LaTeX formula rendering
- **SVG**: Custom chart generation

## Project Structure

```text
src/
├── App.js          # Main application component
├── index.js        # React DOM entry point
├── index.css       # Global styles and Tailwind imports
public/
├── index.html      # HTML template with KaTeX CDN
├── manifest.json   # PWA manifest
package.json        # Dependencies and scripts
tailwind.config.js  # Tailwind configuration
postcss.config.js   # PostCSS configuration
```

## Usage

1. Enter the structural parameters in the input form
2. Click "คำนวณ" (Calculate) to perform the analysis
3. Navigate through the three calculation steps:
   - Step 1: Footing dimensions
   - Step 2: Structural analysis
   - Step 3: Visual diagrams

## Example Values

The application comes pre-loaded with example values from a standard structural engineering textbook problem (Example 10.2.4).

## Contributing

Feel free to submit issues and enhancement requests!

## License

This project is open source and available under the [MIT License](LICENSE).

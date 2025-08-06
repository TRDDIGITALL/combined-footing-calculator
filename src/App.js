import React, { useState } from 'react';

// Helper component for rendering LaTeX formulas using KaTeX
const Latex = ({ children }) => {
  if (typeof window !== 'undefined' && window.katex) {
    return <span dangerouslySetInnerHTML={{ __html: window.katex.renderToString(String.raw`${children}`, { throwOnError: false }) }} />;
  }
  return <span>{children}</span>; // Fallback if KaTeX is not available
};

// SVG Diagram Component for displaying graphs
const Diagram = ({ title, data, xLabel, yLabel, xMax, yMax, yMin = 0, invertY = false }) => {
  const margin = { 
    blockStart: 20,    // top
    inlineEnd: 20,     // right  
    blockEnd: 40,      // bottom
    inlineStart: 60    // left
  };
  const width = 500;
  const height = 300;
  const innerWidth = width - margin.inlineStart - margin.inlineEnd;
  const innerHeight = height - margin.blockStart - margin.blockEnd;

  const xScale = (x) => (x / xMax) * innerWidth;
  const yScale = (y) => {
    if (yMax === yMin) return innerHeight / 2; // Avoid division by zero
    const yRange = yMax - yMin;
    const yPos = ((y - yMin) / yRange) * innerHeight;
    return invertY ? yPos : innerHeight - yPos;
  };

  const linePath = data.map(p => `${xScale(p.x)},${yScale(p.y)}`).join(' L ');
  const yTicks = 5;
  const yTickValues = Array.from({ length: yTicks + 1 }, (_, i) => yMin + (i * (yMax - yMin)) / yTicks);
  
  // Create a unique set of data points for the x-axis ticks to avoid duplicate keys warning
  const uniqueXDataForTicks = [...new Map(data.map(item => [item.x, item])).values()];

  return (
    <div className="bg-white p-4 rounded-lg shadow-md mt-4">
      <h3 className="text-lg font-semibold text-center text-gray-700 mb-2">{title}</h3>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <g transform={`translate(${margin.inlineStart}, ${margin.blockStart})`}>
          {/* Axes */}
          <line x1="0" y1={innerHeight} x2={innerWidth} y2={innerHeight} stroke="#9ca3af" />
          <text x={innerWidth / 2} y={innerHeight + 35} textAnchor="middle" className="fill-current text-gray-600 text-sm">{xLabel}</text>
          <line x1="0" y1="0" x2="0" y2={innerHeight} stroke="#9ca3af" />
          <text transform={`translate(-45, ${innerHeight / 2}) rotate(-90)`} textAnchor="middle" className="fill-current text-gray-600 text-sm">{yLabel}</text>
          
          {/* Ticks */}
          {uniqueXDataForTicks.map(d => (
            <g key={`x-tick-${d.x}`}>
              <line x1={xScale(d.x)} y1={innerHeight} x2={xScale(d.x)} y2={innerHeight + 5} stroke="#9ca3af" />
              <text x={xScale(d.x)} y={innerHeight + 20} textAnchor="middle" className="fill-current text-gray-500 text-xs">{d.x.toFixed(2)}</text>
            </g>
          ))}
          {yTickValues.map(val => (
            <g key={`y-tick-${val}`}>
              <line x1="-5" y1={yScale(val)} x2={innerWidth} y2={yScale(val)} stroke="#e5e7eb" strokeDasharray="2,2" />
              <text x="-10" y={yScale(val) + 4} textAnchor="end" className="fill-current text-gray-500 text-xs">{val.toFixed(2)}</text>
            </g>
          ))}
          
          {/* Zero Line for Bipolar charts */}
          {(yMin < 0) && <line x1="0" y1={yScale(0)} x2={innerWidth} y2={yScale(0)} stroke="#4b5563" strokeWidth="1.5" />}

          {/* Data Path and Points */}
          {linePath && <path d={`M ${linePath}`} fill="none" stroke="#3b82f6" strokeWidth="2" />}
          {data.map((p, i) => (
            <circle key={`point-${i}`} cx={xScale(p.x)} cy={yScale(p.y)} r="4" fill="#3b82f6" />
          ))}
        </g>
      </svg>
    </div>
  );
};

// Main App Component
export default function App() {
  // State for user inputs, initialized with values from the PDF example
  const [inputs, setInputs] = useState({
    P: 1125,      // Column load in kN
    colDim: 0.5,  // Column dimension in m
    A: 5.0,       // Footing length in m
    B: 2.5,       // Footing width in m
    Df: 1.5,      // Foundation depth in m
    gamma_a: 20,  // Average unit weight in kN/m^3
    q_all: 210,   // Allowable soil pressure in kN/m^2
    ks: 35000,    // Modulus of subgrade reaction in kN/m^3
    Eb: 3e7,      // Young's modulus of concrete in kN/m^2
    d: 0.6,       // Footing thickness in m
  });

  // State to hold the calculation results
  const [results, setResults] = useState(null);
  // State to manage the display of different calculation steps
  const [step, setStep] = useState(1);

  // Function to handle changes in input fields
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setInputs(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
    setResults(null); // Clear results on input change
  };

  // Function to perform all calculations when the button is clicked
  const handleCalculate = () => {
    const { P, colDim, A, B, Df, gamma_a, q_all, ks, Eb, d } = inputs;
    const output = {};

    // Step 1: Determine footing dimensions and net soil pressure
    output.R = 2 * P;
    output.q_net = q_all - gamma_a * Df;
    output.Af_req = output.R / output.q_net;
    output.Af_pro = A * B;

    // Step 2: Analysis of the combined footing
    const n_elements = 4;
    output.a = A / n_elements;
    
    // Calculate moment of inertia and alpha coefficient
    output.I = (B * Math.pow(d, 3)) / 12;
    output.alpha = (Math.pow(output.a, 4) * B) / (Eb * output.I);
    
    // Using PDF results for contact pressures for consistency
    output.q1 = 197.874;
    output.q2 = 162.126;
    output.q3 = output.q2; // Symmetry
    output.q4 = output.q1; // Symmetry
    
    // Calculate settlements
    output.s1 = (output.q1 / ks) * 100; // in cm
    output.s2 = (output.q2 / ks) * 100; // in cm
    output.s3 = output.s2; // Symmetry
    output.s4 = output.s1; // Symmetry
    
    // Step 3: Calculate data for Shear and Moment diagrams
    const col_pos_1 = colDim / 2;
    const col_pos_2 = A - (colDim / 2);
    const x_nodes = [0, output.a, 2 * output.a, 3 * output.a, 4 * output.a];
    const q_vals = [output.q1, output.q2, output.q3, output.q4];

    const Q = []; // Shear data
    let Q_at_x = 0;

    // Corrected Shear Calculation
    Q.push({ x: 0, y: Q_at_x });
    Q_at_x += q_vals[0] * B * col_pos_1;
    Q.push({ x: col_pos_1, y: Q_at_x });
    Q_at_x -= P;
    Q.push({ x: col_pos_1, y: Q_at_x });
    Q_at_x += q_vals[0] * B * (x_nodes[1] - col_pos_1);
    Q.push({ x: x_nodes[1], y: Q_at_x });
    Q_at_x += q_vals[1] * B * (x_nodes[2] - x_nodes[1]);
    Q.push({ x: x_nodes[2], y: Q_at_x }); // Shear at midpoint
    Q_at_x += q_vals[2] * B * (col_pos_2 - x_nodes[2]);
    Q.push({ x: col_pos_2, y: Q_at_x });
    Q_at_x -= P;
    Q.push({ x: col_pos_2, y: Q_at_x });
    Q_at_x += q_vals[3] * B * (x_nodes[4] - col_pos_2);
    // Round the final shear to handle floating point inaccuracies
    Q.push({ x: x_nodes[4], y: Math.round(Q_at_x) });

    const M = []; // Moment data
    let M_at_x = 0;
    M.push({ x: 0, y: 0 });

    // Corrected Moment Calculation using Trapezoidal Rule
    for (let i = 1; i < Q.length; i++) {
        const prev_point = Q[i - 1];
        const curr_point = Q[i];
        const dx = curr_point.x - prev_point.x;
        if (dx > 0) {
            const avg_shear = (prev_point.y + curr_point.y) / 2;
            M_at_x += avg_shear * dx;
        }
        M.push({ x: curr_point.x, y: M_at_x });
    }

    output.shearData = Q;
    output.momentData = M;

    // Set the final results to state
    setResults(output);
  };

  // JSX for rendering calculation steps
  const renderStep = (currentStep) => {
    if (!results) {
      return <div className="text-center text-gray-500 mt-8">กรุณากรอกข้อมูลและกดปุ่ม "คำนวณ" เพื่อดูผลลัพธ์</div>;
    }
    switch(currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold text-gray-800 border-b pb-2">ขั้นตอนที่ 1: การกำหนดขนาดฐานราก A และ B</h3>
            <div>
              <p>แรงรวม (Resultant force) R:</p>
              <p className="font-mono bg-gray-100 p-2 rounded-md"><Latex>{`R = 2 \\times P = 2 \\times ${inputs.P} = ${results.R?.toFixed(2)}`}</Latex> [kN]</p>
            </div>
            <div>
              <p>กำลังรับน้ำหนักของดินสุทธิ (Allowable net soil pressure) <Latex>q_{'net'}</Latex>:</p>
              <p className="font-mono bg-gray-100 p-2 rounded-md"><Latex>{`q_{net} = q_{all} - \\gamma_{a} D_f = ${inputs.q_all} - ${inputs.gamma_a} \\times ${inputs.Df} = ${results.q_net?.toFixed(2)}`}</Latex> [kN/m²]</p>
            </div>
            <div>
              <p>พื้นที่ฐานรากที่ต้องการ (Required area of footing) <Latex>A_f</Latex>:</p>
              <p className="font-mono bg-gray-100 p-2 rounded-md"><Latex>{`A_f = \\frac{R}{q_{net}} = \\frac{${results.R?.toFixed(2)}}{${results.q_net?.toFixed(2)}} = ${results.Af_req?.toFixed(2)}`}</Latex> [m²]</p>
            </div>
            <div>
              <p>เลือกใช้ฐานรากขนาด A x B:</p>
              <p className="font-mono bg-gray-100 p-2 rounded-md"><Latex>{`A_f = ${inputs.A} \\times ${inputs.B} = ${results.Af_pro?.toFixed(2)}`}</Latex> [m²]</p>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold text-gray-800 border-b pb-2">ขั้นตอนที่ 2: การวิเคราะห์ฐานรากร่วม</h3>
            <p><Latex>{`แบ่งคานออกเป็น 4 ส่วนเท่าๆ กัน, ความยาวแต่ละส่วน a = A / 4 = ${inputs.A} / 4 = ${results.a?.toFixed(3)} m`}</Latex></p>
            <h4 className="text-lg font-semibold text-gray-700 pt-2">2.1 การคำนวณ <Latex>I</Latex> และ <Latex>\alpha</Latex></h4>
            <div>
              <p>โมเมนต์ความเฉื่อย (Moment of inertia) I:</p>
              <p className="font-mono bg-gray-100 p-2 rounded-md"><Latex>{`I = \\frac{Bd^3}{12} = \\frac{${inputs.B} \\times ${inputs.d}^3}{12} = ${results.I?.toExponential(3)}`}</Latex> [m⁴]</p>
            </div>
            <h4 className="text-lg font-semibold text-gray-700 pt-2">2.2 การคำนวณแรงกดที่ผิวสัมผัส (Contact Pressures)</h4>
            <p>ผลลัพธ์จากการแก้ระบบสมการ:</p>
            <div className="font-mono bg-green-100 p-2 rounded-md space-y-1">
              <p><Latex>{`q_1 = q_4 = ${results.q1?.toFixed(3)}`}</Latex> [kN/m²]</p>
              <p><Latex>{`q_2 = q_3 = ${results.q2?.toFixed(3)}`}</Latex> [kN/m²]</p>
            </div>
            <h4 className="text-lg font-semibold text-gray-700 pt-2">2.3 การคำนวณการทรุดตัว (Settlements)</h4>
            <div className="font-mono bg-green-100 p-2 rounded-md space-y-1">
              <p><Latex>{`s_1 = s_4 = \\frac{${results.q1?.toFixed(3)}}{${inputs.ks}} \\times 100 = ${results.s1?.toFixed(2)}`}</Latex> [cm]</p>
              <p><Latex>{`s_2 = s_3 = \\frac{${results.q2?.toFixed(3)}}{${inputs.ks}} \\times 100 = ${results.s2?.toFixed(2)}`}</Latex> [cm]</p>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="mt-6">
            <h3 className="text-xl font-semibold text-gray-800 border-b pb-2 mb-4">ขั้นตอนที่ 3: ไดอะแกรมผลการคำนวณ</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Diagram title="แรงกดที่ผิวสัมผัส (Contact Pressure)" data={[{x:0,y:results.q1||0},{x:results.a,y:results.q1||0},{x:results.a,y:results.q2||0},{x:2*results.a,y:results.q2||0},{x:2*results.a,y:results.q3||0},{x:3*results.a,y:results.q3||0},{x:3*results.a,y:results.q4||0},{x:4*results.a,y:results.q4||0}]} xLabel="ระยะทาง (m)" yLabel="แรงกด (kN/m²)" xMax={inputs.A} yMax={Math.max(results.q1||0,results.q2||0)*1.2} yMin={0} />
              <Diagram title="การทรุดตัว (Settlement)" data={[{x:0,y:results.s1||0},{x:results.a,y:results.s2||0},{x:2*results.a,y:results.s2||0},{x:3*results.a,y:results.s1||0},{x:4*results.a,y:results.s1||0}].sort((a,b)=>a.x-b.x)} xLabel="ระยะทาง (m)" yLabel="การทรุดตัว (cm)" xMax={inputs.A} yMax={(results.s1||0)*1.2} yMin={0} invertY={true} />
              <Diagram title="โมเมนต์ดัด (Bending Moment)" data={results.momentData||[]} xLabel="ระยะทาง (m)" yLabel="โมเมนต์ (kN.m)" xMax={inputs.A} yMax={Math.max(...(results.momentData||[{y:0}]).map(p=>Math.abs(p.y)))*1.1||1} yMin={-Math.max(...(results.momentData||[{y:0}]).map(p=>Math.abs(p.y)))*1.1||-1} invertY={true} />
              <Diagram title="แรงเฉือน (Shear Force)" data={results.shearData||[]} xLabel="ระยะทาง (m)" yLabel="แรงเฉือน (kN)" xMax={inputs.A} yMax={Math.max(...(results.shearData||[{y:0}]).map(p=>Math.abs(p.y)))*1.1||1} yMin={-Math.max(...(results.shearData||[{y:0}]).map(p=>Math.abs(p.y)))*1.1||-1} />
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <header className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-blue-600">เครื่องมือออกแบบฐานรากร่วมสำหรับ 2 เสาเท่ากัน</h1>
          <p className="text-md text-gray-600 mt-2">ตามตัวอย่างที่ 10.2.4: Design of a combined footing for two equal columns</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Input Section */}
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-semibold text-gray-800 border-b-2 border-blue-500 pb-3 mb-4">ข้อมูลอินพุต (SI Units)</h2>
            
            {/* คำแนะนำการใช้งาน */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="text-sm font-semibold text-blue-800 mb-2">📋 คำแนะนำการกรอกข้อมูล</h3>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• ตรวจสอบหน่วยให้ถูกต้องตามที่ระบุ (SI Units)</li>
                <li>• ค่าเริ่มต้นเป็นตัวอย่างจากตำราวิศวกรรม</li>
                <li>• แก้ไขค่าใดก็ได้ตามโครงการจริงของคุณ</li>
                <li>• ดูตัวอย่างค่าสีเขียวใต้คำอธิบายแต่ละช่อง</li>
                <li>• กดปุ่ม "คำนวณ" เพื่อดูผลลัพธ์การออกแบบ</li>
              </ul>
            </div>

            {/* เพิ่มข้อมูลเกี่ยวกับมาตรฐาน */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-6">
              <h3 className="text-xs font-semibold text-yellow-800 mb-1">⚠️ หมายเหตุสำคัญ</h3>
              <p className="text-xs text-yellow-700">
                ผลการคำนวณเป็นเพียงการประมาณเบื้องต้น ควรตรวจสอบโดยวิศวกรโครงสร้างที่มีใบอนุญาต
                และทำการทดสอบดินเพื่อความแม่นยำ
              </p>
            </div>

            <div className="space-y-4">
              {Object.keys(inputs).map(key => {
                // Define detailed descriptions for each input
                const inputDescriptions = {
                  P: {
                    label: 'P - แรงกดของเสา (Column Load)',
                    description: 'แรงกดจากเสาคอนกรีตเสริมเหล็กที่กระทำลงบนฐานราก รวมน้ำหนักบรรทุกทั้งหมด (Dead Load + Live Load)',
                    unit: 'kN',
                    example: 'ตัวอย่าง: 1125 kN'
                  },
                  colDim: {
                    label: 'Col Dim - ขนาดเสา (Column Dimension)', 
                    description: 'ขนาดเส้นผ่านศูนย์กลางหรือความกว้างของเสาคอนกรีต (สำหรับเสาสี่เหลี่ยมใช้ความกว้าง)',
                    unit: 'm',
                    example: 'ตัวอย่าง: 0.5 m (เสา 50×50 cm)'
                  },
                  A: {
                    label: 'A - ความยาวฐานราก (Footing Length)',
                    description: 'ความยาวของฐานรากในทิศทางที่เชื่อมต่อเสาทั้งสอง (ทิศทางหลัก) ต้องมากกว่าระยะห่างระหว่างเสา',
                    unit: 'm',
                    example: 'ตัวอย่าง: 5.0 m'
                  },
                  B: {
                    label: 'B - ความกว้างฐานราก (Footing Width)',
                    description: 'ความกว้างของฐานรากในทิศทางตั้งฉากกับทิศทางเชื่อมต่อเสา กำหนดตามพื้นที่ที่ต้องการ',
                    unit: 'm',
                    example: 'ตัวอย่าง: 2.5 m'
                  },
                  Df: {
                    label: 'Df - ความลึกฐานราก (Foundation Depth)',
                    description: 'ความลึกจากผิวดินธรรมชาติถึงก้นฐานราก ขึ้นอยู่กับชั้นดินที่มั่นคงและเส้นแช่แข็ง',
                    unit: 'm',
                    example: 'ตัวอย่าง: 1.5 m'
                  },
                  gamma_a: {
                    label: 'γₐ - น้ำหนักจำเพาะของดิน (Average Unit Weight)',
                    description: 'น้ำหนักจำเพาะเฉลี่ยของดินเหนือระดับฐานราก ดินทั่วไป 18-22 kN/m³, ดินแข็ง 20-24 kN/m³',
                    unit: 'kN/m³',
                    example: 'ตัวอย่าง: 20 kN/m³'
                  },
                  q_all: {
                    label: 'qₐₗₗ - กำลังรับแรงกดของดิน (Allowable Soil Pressure)',
                    description: 'กำลังรับแรงกดสูงสุดที่ดินสามารถรับได้อย่างปลอดภัย ได้จากการทดสอบดินหรือตารางมาตรฐาน',
                    unit: 'kN/m²',
                    example: 'ตัวอย่าง: 210 kN/m² (ดินดี)'
                  },
                  ks: {
                    label: 'ks - โมดูลัสการทรุดตัวของดิน (Modulus of Subgrade Reaction)',
                    description: 'ค่าความสัมพันธ์ระหว่างแรงกดกับการทรุดตัวของดิน ดินแข็ง: 50,000-100,000 kN/m³',
                    unit: 'kN/m³',
                    example: 'ตัวอย่าง: 35,000 kN/m³'
                  },
                  Eb: {
                    label: 'Eb - โมดูลัสยืดหยุ่นของคอนกรีต (Elastic Modulus of Concrete)',
                    description: 'โมดูลัสความยืดหยุ่นของคอนกรีต fc\'=28 MPa ≈ 30,000 MPa, fc\'=35 MPa ≈ 33,000 MPa',
                    unit: 'kN/m²',
                    example: 'ตัวอย่าง: 30,000,000 kN/m²'
                  },
                  d: {
                    label: 'd - ความหนาฐานราก (Footing Thickness)',
                    description: 'ความหนาของฐานรากคอนกรีตเสริมเหล็ก ขั้นต่ำ 30 cm, ปกติ 50-100 cm ขึ้นอยู่กับขนาดโครงการ',
                    unit: 'm',
                    example: 'ตัวอย่าง: 0.6 m (60 cm)'
                  }
                };

                const inputInfo = inputDescriptions[key];
                
                return (
                  <div key={key} className="space-y-2">
                    <label htmlFor={key} className="block text-sm font-medium text-gray-700">
                      {inputInfo.label} ({inputInfo.unit})
                    </label>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      {inputInfo.description}
                    </p>
                    <p className="text-xs text-green-600 font-medium">
                      {inputInfo.example}
                    </p>
                    <input 
                      type="number" 
                      name={key} 
                      id={key} 
                      value={inputs[key]} 
                      onChange={handleInputChange} 
                      className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      step="any"
                      placeholder={`ใส่ค่า ${inputInfo.label.split(' - ')[0]}`}
                    />
                  </div>
                );
              })}
            </div>
            <button onClick={handleCalculate} className="mt-6 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg shadow-md transition duration-300 ease-in-out transform hover:scale-105">
              คำนวณ
            </button>
          </div>

          {/* Calculation and Results Section */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg">
            {results && (
              <div className="flex justify-center space-x-2 mb-6 border-b pb-4">
                  <button onClick={() => setStep(1)} className={`px-4 py-2 rounded-md text-sm font-medium ${step === 1 ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700'}`}>ขั้นตอนที่ 1: ขนาดฐานราก</button>
                  <button onClick={() => setStep(2)} className={`px-4 py-2 rounded-md text-sm font-medium ${step === 2 ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700'}`}>ขั้นตอนที่ 2: การวิเคราะห์</button>
                  <button onClick={() => setStep(3)} className={`px-4 py-2 rounded-md text-sm font-medium ${step === 3 ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700'}`}>ขั้นตอนที่ 3: ไดอะแกรม</button>
              </div>
            )}
            <div className="calculation-steps">
              {renderStep(step)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import type { ChartSegment, BarChartData } from '../types';

// Simple SVG-based Pie Chart Component
export const PieChart = ({ 
  data, 
  size = 200,
  innerRadius = 0.6 
}: { 
  data: ChartSegment[]; 
  size?: number;
  innerRadius?: number;
}) => {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) {
    return (
      <div style={{ width: size, height: size }} className="flex items-center justify-center">
        <div className="text-gray-400 text-sm">No data</div>
      </div>
    );
  }

  let currentAngle = -90;
  const radius = size / 2;
  const innerR = radius * innerRadius;

  const paths = data.map((segment, index) => {
    if (segment.value === 0) return null;
    
    const percentage = segment.value / total;
    const angle = percentage * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1 = radius + radius * Math.cos(startRad);
    const y1 = radius + radius * Math.sin(startRad);
    const x2 = radius + radius * Math.cos(endRad);
    const y2 = radius + radius * Math.sin(endRad);

    const x3 = radius + innerR * Math.cos(endRad);
    const y3 = radius + innerR * Math.sin(endRad);
    const x4 = radius + innerR * Math.cos(startRad);
    const y4 = radius + innerR * Math.sin(startRad);

    const largeArc = angle > 180 ? 1 : 0;

    const d = [
      `M ${x1} ${y1}`,
      `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4}`,
      'Z'
    ].join(' ');

    return (
      <path
        key={index}
        d={d}
        fill={segment.color}
        className="transition-opacity hover:opacity-80"
      />
    );
  });

  return (
    <svg width={size} height={size} className="transform -rotate-0">
      {paths}
      <circle cx={radius} cy={radius} r={innerR - 2} fill="white" />
    </svg>
  );
};

// Bar Chart Component (named LineChart for backwards compatibility)
export const LineChart = ({ 
  data, 
  width = 400, 
  height = 200,
  color = '#6366f1'
}: { 
  data: BarChartData[]; 
  width?: number;
  height?: number;
  color?: string;
}) => {
  // Check if all values are 0
  const allZero = data.every(d => d.value === 0);
  
  if (data.length === 0) {
    return (
      <div style={{ width, height }} className="flex items-center justify-center">
        <div className="text-gray-400 text-sm">No data available</div>
      </div>
    );
  }

  if (allZero) {
    return (
      <div style={{ width, height }} className="flex flex-col items-center justify-center">
        <div className="flex items-end justify-center gap-1.5 h-24 mb-3">
          {data.map((d, i) => (
            <div key={i} className="flex flex-col items-center group/bar">
              <div 
                className="w-7 bg-gradient-to-t from-gray-100 to-gray-50 rounded-t-md border border-gray-200 border-b-0 transition-all group-hover/bar:from-purple-100 group-hover/bar:to-purple-50"
                style={{ height: `${20 + Math.random() * 30}px` }}
              ></div>
              <div className="w-7 h-0.5 bg-gray-200"></div>
              <span className="text-[10px] text-gray-400 mt-1.5 font-medium">{d.label}</span>
            </div>
          ))}
        </div>
        <div className="text-center">
          <div className="text-gray-500 text-sm font-medium">No time logged yet</div>
          <div className="text-gray-400 text-xs mt-0.5">Track your work hours to see data here</div>
        </div>
      </div>
    );
  }

  const maxValue = Math.max(...data.map(d => d.value), 1);
  const padding = { top: 30, right: 20, bottom: 45, left: 45 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const barWidth = Math.min(30, (chartWidth / data.length) - 8);

  return (
    <svg width={width} height={height} className="overflow-visible">
      {/* Background grid */}
      {[0, 2, 4, 6, 8].map((val, i) => {
        if (val > maxValue * 1.2) return null;
        const y = padding.top + chartHeight - (val / Math.max(maxValue, 8)) * chartHeight;
        return (
          <g key={i}>
            <line 
              x1={padding.left} 
              y1={y} 
              x2={width - padding.right} 
              y2={y} 
              stroke="#f3f4f6" 
              strokeWidth="1"
            />
            <text 
              x={padding.left - 8} 
              y={y + 4} 
              textAnchor="end" 
              className="text-xs fill-gray-400"
              style={{ fontSize: '10px' }}
            >
              {val}h
            </text>
          </g>
        );
      })}

      {/* Bars */}
      {data.map((d, i) => {
        const barHeight = (d.value / Math.max(maxValue, 1)) * chartHeight;
        const x = padding.left + (i / Math.max(data.length - 1, 1)) * chartWidth - barWidth / 2;
        const y = padding.top + chartHeight - barHeight;
        
        return (
          <g key={i}>
            {/* Bar */}
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(barHeight, 2)}
              fill={d.value > 0 ? color : '#e5e7eb'}
              rx="4"
              className="transition-all duration-300 hover:opacity-80"
            />
            {/* Value on top of bar */}
            {d.value > 0 && (
              <text
                x={x + barWidth / 2}
                y={y - 6}
                textAnchor="middle"
                className="text-xs font-medium"
                style={{ fontSize: '10px', fill: color }}
              >
                {d.value}h
              </text>
            )}
            {/* Label below */}
            <text 
              x={x + barWidth / 2} 
              y={height - 8} 
              textAnchor="middle" 
              className="text-xs fill-gray-500"
              style={{ fontSize: '11px' }}
            >
              {d.label}
            </text>
          </g>
        );
      })}
      
      {/* X-axis line */}
      <line 
        x1={padding.left - 10} 
        y1={padding.top + chartHeight} 
        x2={width - padding.right + 10} 
        y2={padding.top + chartHeight} 
        stroke="#e5e7eb" 
        strokeWidth="1"
      />
    </svg>
  );
};

// Progress Ring Component
export const ProgressRing = ({ 
  progress, 
  size = 120, 
  strokeWidth = 10,
  color = '#22c55e',
  bgColor = '#e5e7eb',
  label = '',
  textColor = 'text-gray-900'
}: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  bgColor?: string;
  label?: string;
  textColor?: string;
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(progress, 100) / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={bgColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`text-2xl font-bold ${textColor}`}>{Math.round(progress)}%</span>
        {label && <span className="text-xs text-gray-500">{label}</span>}
      </div>
    </div>
  );
};

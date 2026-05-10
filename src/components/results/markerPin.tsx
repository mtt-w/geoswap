import React from 'react'

interface MarkerPinProps {
  color: string
  strokeColor: string
}

const MarkerPin: React.FC<MarkerPinProps> = ({ color, strokeColor }) => {
  return (
    <svg
      width='16'
      height='16'
      viewBox='0 0 16 16'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
    >
      <circle
        cx='8'
        cy='8'
        r='7'
        fill={color}
        stroke={strokeColor}
        strokeWidth='2'
      />
    </svg>
  )
}

export { MarkerPin }

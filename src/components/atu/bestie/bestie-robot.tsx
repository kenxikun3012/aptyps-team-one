"use client";
import { useId } from "react";
export type RobotMood =
  "idle" | "happy" | "thinking" | "talking" | "listening" | "sleeping" | "concerned" | "excited" | "waking";
export default function BestieRobot({
  mood = "idle",
  eyes = [0, 0],
}: {
  mood?: RobotMood;
  eyes?: [number, number];
}) {
  const id = useId().replace(/:/g, "");
  const smile = mood === "happy" || mood === "excited" || mood === "waking";
  return (
    <svg className={"bestie-robot " + mood} viewBox="0 0 160 170" aria-hidden="true">
      <defs>
        <linearGradient id={id + "shell"} x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".55" stopColor="#e7f3ff" />
          <stop offset="1" stopColor="#a7abed" />
        </linearGradient>
        <linearGradient id={id + "face"} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#344869" />
          <stop offset="1" stopColor="#101c39" />
        </linearGradient>
        <linearGradient id={id + "blue"} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#b3e8ff" />
          <stop offset="1" stopColor="#a38af6" />
        </linearGradient>
        <radialGradient id={id + "shadow"}>
          <stop stopColor="#6176a3" stopOpacity=".3" />
          <stop offset="1" stopColor="#6176a3" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="80" cy="158" rx="51" ry="9" fill={"url(#" + id + "shadow)"} />
      <g className="bestie-body">
        <rect x="54" y="101" width="52" height="47" rx="23" fill={"url(#" + id + "shell)"} stroke="#b9c6ef" />
        <ellipse cx="80" cy="143" rx="13" ry="3" fill="#a6b7fc" />
        <path
          className="bestie-heart"
          d="M80 132C55 117 70 107 80 118C90 107 105 117 80 132Z"
          fill="#aa8ef5"
        />
        <g className="bestie-hand">
          <ellipse
            cx="33"
            cy="121"
            rx="11"
            ry="17"
            transform="rotate(23 33 121)"
            fill={"url(#" + id + "shell)"}
            stroke="#b9c6ef"
          />
          <ellipse cx="33" cy="125" rx="5" ry="7" fill={"url(#" + id + "blue)"} />
        </g>
        <g className="bestie-wave">
          <ellipse
            cx="127"
            cy="121"
            rx="11"
            ry="17"
            transform="rotate(-23 127 121)"
            fill={"url(#" + id + "shell)"}
            stroke="#b9c6ef"
          />
          <ellipse cx="127" cy="125" rx="5" ry="7" fill={"url(#" + id + "blue)"} />
        </g>
        <g className="bestie-head">
          <path d="M80 25V11" stroke="#b1b7e7" strokeWidth="6" strokeLinecap="round" />
          <circle cx="80" cy="9" r="7" fill="#a8e5ff" stroke="#ad9ce9" strokeWidth="2" />
          <rect x="16" y="49" width="14" height="33" rx="7" fill={"url(#" + id + "blue)"} />
          <rect x="130" y="49" width="14" height="33" rx="7" fill={"url(#" + id + "blue)"} />
          <rect
            x="23"
            y="24"
            width="114"
            height="85"
            rx="40"
            fill={"url(#" + id + "shell)"}
            stroke="#bdc8ed"
          />
          <rect x="33" y="37" width="94" height="62" rx="28" fill={"url(#" + id + "face)"} />
          <path
            d="M48 44Q79 34 101 44"
            stroke="#fff"
            strokeOpacity=".2"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
          <g
            className="bestie-eyes"
            transform={`translate(${eyes[0]} ${eyes[1]})`}
            fill="#a6e8ff"
            stroke="#a6e8ff"
            strokeWidth="4"
            strokeLinecap="round"
          >
            {mood === "sleeping" ? (
              <>
                <path d="M51 66h17M92 66h17" />
              </>
            ) : smile ? (
              <>
                <path d="M51 68q8-14 17 0M92 68q8-14 17 0" fill="none" />
              </>
            ) : (
              <>
                <ellipse cx="61" cy="65" rx="7" ry="11" />
                <ellipse cx="99" cy="65" rx="7" ry="11" />
              </>
            )}
          </g>
          {mood === "thinking" ? (
            <g className="bestie-dots" fill="#c6deff">
              <circle cx="70" cy="84" r="2" />
              <circle cx="80" cy="84" r="2" />
              <circle cx="90" cy="84" r="2" />
            </g>
          ) : mood === "talking" ? (
            <ellipse className="bestie-mouth" cx="80" cy="85" rx="7" ry="5" fill="#a6e8ff" />
          ) : (
            <path
              d={mood === "concerned" ? "M74 87q6-6 12 0" : "M73 83q7 8 14 0"}
              fill="none"
              stroke="#a6e8ff"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
          <ellipse cx="47" cy="78" rx="6" ry="2" fill="#be92f1" opacity=".7" />
          <ellipse cx="113" cy="78" rx="6" ry="2" fill="#be92f1" opacity=".7" />
        </g>
      </g>
    </svg>
  );
}

import "./index.css";
import { Composition } from "remotion";
import { AsciiMarquee, DURATION } from "./AsciiMarquee";
import { fableTheme, probantTheme } from "./themes";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AsciiMarquee"
        component={AsciiMarquee}
        durationInFrames={DURATION}
        fps={24}
        width={1080}
        height={1080}
        defaultProps={fableTheme}
      />
      <Composition
        id="ProbantIntro"
        component={AsciiMarquee}
        durationInFrames={DURATION}
        fps={24}
        width={1080}
        height={1080}
        defaultProps={probantTheme}
      />
    </>
  );
};

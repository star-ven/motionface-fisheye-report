import {Composition, registerRoot} from 'remotion';
import {EpisodeData, FisheyeStudy} from './Fisheye';

const Root = () => <>
  <Composition id="FisheyeStudy" component={FisheyeStudy} width={1080} height={1102} fps={30} durationInFrames={61}/>
  <Composition id="EpisodeData" component={EpisodeData} width={1080} height={1920} fps={30} durationInFrames={231}/>
</>;
registerRoot(Root);

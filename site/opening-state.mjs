// Public website presentation state (not native TNOS/TranquilSpeak execution).
// Approved Revision 2 is the only authority for text and sequential subjects.
// The rendered scene and audio are qualified independently; no narration timer
// can advance the presentation without a real audio playback observation.
import {OPENING_TRACKS,VISITOR_NAME_SLOT,openingTrackForPhase,visibleOpeningSegment}
  from './opening-script.mjs';
import {initialPresentationAuthority,reconcileOpeningPresentation} from './presentation-authority.mjs?v=20261225-recorded-principles-1';
import {POWER_SCREEN_RGB,PRINCIPLES,initialPrincipleScene,requestPrincipleScene,admitPrincipleScene,principleAction} from './causal-presentation.mjs?v=20261225-recorded-principles-1';

// Four physical A2 structural influences are derived from actual observed
// Heart sound energy, not an independent animation timer or page phase guess.
const STILL_BLOOM=Object.freeze(Array.from({length:4},()=>Object.freeze({x:0,y:0})));
// Sculptural ribbon flow is independent of narration, mouth shapes and PCM.
// The observed animation frame supplies elapsed time; only the reducer
// establishes the field. Four phased bends travel through the structure.
function ribbonFlowAt(elapsedMs,reducedMotion=false){
  if(reducedMotion)return STILL_BLOOM;
  const t=elapsedMs/1000;
  const wave=(phase)=>Math.sin(t*.66-phase);
  const drift=(phase)=>Math.sin(t*.31-phase)*.22;
  const amplitude=.067;
  return Object.freeze([
    Object.freeze({x:amplitude*(wave(0)*.42+drift(.3)),y:amplitude*wave(0)}),
    Object.freeze({x:amplitude*(-wave(.95)*.56+drift(1.2)),y:amplitude*wave(.95)*.58}),
    Object.freeze({x:amplitude*(wave(2.1)*.69+drift(2.4)),y:-amplitude*wave(2.1)*.74}),
    Object.freeze({x:amplitude*(-wave(3.05)*.32+drift(3.2)),y:-amplitude*wave(3.05)*.43})
  ]);
}
export const initialState=Object.freeze({
  presentation:initialPresentationAuthority,
  principleScene:initialPrincipleScene,
  experienceScene:Object.freeze({requested:null,observed:null,generation:0}),
  phase:'dormant',track:null,cueIndex:0,resumeCueIndex:null,visitorName:null,nameDecision:null,
  browserLocale:null,presentationLocale:null,languageStatus:'unobserved',
  localizedTracks:null,localizedNameLine:null,localizedAudioPositionMs:null,
  localizedCompletedCue:-1,
  renderStatus:'uninitialized',renderEvidence:null,renderFailure:null,
  inferenceStatus:'idle',
  speaking:false,speechToken:0,voiceSupported:null,speechStatus:'not-requested',speechFailureReason:null,
  playbackPositionMs:null,generatedPositionMs:null,envelopePositionMs:null,
  observedSpeechPose:null,observedAudioLevel:0,bloomMotion:STILL_BLOOM,flowPhase:0,bodyMotionMode:'flow',visualExpression:'rest',nameAudioCompleted:false,nameAudioPlaying:false,nameSynthesisStatus:'not-requested',
  nameInsertionStatus:'not-requested',nameSlotObserved:false,nameSeamHeld:false,authoredAudioEnded:false,enteredAt:0,
  context:Object.freeze({
    who:'unidentified visitor',what:'Violet',when:'unstarted',
    where:'TNOS public introduction',why:'arrival',how:'await activation',
    extent:'not started'
  })
});
const phases=new Set(['dormant','asking-name','welcome','orientation','presentation']);
const finalSpeechStatuses=new Set(['completed','unavailable','failed','interrupted']);

export function openingMessage(state){
  if(state.phase==='dormant')return '';
  if(state.track==='principles')return state.principleScene.text||'';
  const track=state.track||openingTrackForPhase(state.phase);
  if(state.nameAudioPlaying&&state.nameDecision==='provided')
    return state.localizedNameLine||VISITOR_NAME_SLOT.text(state.visitorName);
  // The next prerecorded paragraph has not played while the approved
  // name seam is held. Captions must not get ahead of actual speech.
  if(state.nameSeamHeld&&state.track==='after-name')
    return state.localizedTracks?.['after-name']?.[VISITOR_NAME_SLOT.afterCueIndex]?.text||
      OPENING_TRACKS['after-name'][VISITOR_NAME_SLOT.afterCueIndex].text;
  return state.localizedTracks?.[track]?.[state.cueIndex]?.text||
    visibleOpeningSegment(track,state.cueIndex,null);
}
export function nameChoiceReady(state){
  return state.phase==='asking-name' && state.speechStatus==='completed'
    && state.cueIndex===OPENING_TRACKS['asking-name'].length-1;
}

export function reduceOpening(state,event){
  if(!event||typeof event.type!=='string')return state;
  const when=Number.isFinite(event.at)?event.at:null;
  let patch=null;
  switch(event.type){
    case 'EXPERIENCE_SCENE_OBSERVED': {
      const p=state.experienceScene,e=event.evidence;
      if(e?.type==='experience-scene-observed'&&e.generation===p.generation&&e.pose===p.requested&&
        e.personDrawn===true&&e.computerDrawn===true&&e.screenDrawn===true&&
        Array.isArray(e.pixel)&&e.pixel.length===3&&e.pixel.every(x=>Number.isInteger(x)&&x>=0&&x<=255)&&
        (p.requested==='power-contact'?e.pixel.every(x=>x===0)&&e.contact===true:e.pixel.every((x,i)=>x===POWER_SCREEN_RGB[i])))
        patch={experienceScene:Object.freeze({...p,observed:Object.freeze({...e,pixel:Object.freeze([...e.pixel])})})};
      break;
    }
    case 'PRINCIPLE_SCENE_OBSERVED': {
      const p=admitPrincipleScene(state.principleScene,event.evidence);
      if(p!==state.principleScene)patch={principleScene:p,track:'principles',cueIndex:p.cue,
        phase:'presentation',speaking:false,speechStatus:'completed'};
      break;
    }
    case 'PRINCIPLE_TEXT_READY':
      if(state.track==='principles'&&state.principleScene.delivery==='preparing-speech'&&
        event.generation===state.principleScene.generation&&typeof event.text==='string'&&event.text.trim()&&
        (state.browserLocale?.split('-')[0]==='en'?event.audioAsset==='/site/audio/violet-heart-principle-'+state.principleScene.cue+'.mp3':event.audioAsset===null)&&
        (PRINCIPLES[state.principleScene.cue].action===null?event.action===null:typeof event.action==='string'&&event.action.trim()))
        patch={principleScene:Object.freeze({...state.principleScene,text:event.text,action:event.action,audioAsset:event.audioAsset,delivery:'requested-speech'}),
          speaking:false,speechStatus:'pending',speechToken:state.speechToken+1,speechFailureReason:null,
          observedSpeechPose:null,observedAudioLevel:0,localizedAudioPositionMs:null};
      break;
    case 'PRINCIPLE_TEXT_FAILED':
      if(state.track==='principles'&&state.principleScene.delivery==='preparing-speech'&&event.generation===state.principleScene.generation)
        patch={speechStatus:'failed',speechFailureReason:String(event.reason||'Continuation narration unavailable')};
      break;
    case 'PRINCIPLE_SPEECH_STARTED':
      if(state.track==='principles'&&state.speechStatus==='pending'&&event.token===state.speechToken&&
        (state.principleScene.audioAsset?event.source==='observed-authored-audio'&&event.assetId===state.principleScene.audioAsset:event.source==='observed-generated-piper-audio'&&event.assetId==='generated-piper:'+event.token))
        patch={speaking:true,speechStatus:'speaking',principleScene:Object.freeze({...state.principleScene,delivery:'speaking'})};
      break;
    case 'PRINCIPLE_AUDIO_FRAME':
      if(state.track==='principles'&&state.speaking&&event.token===state.speechToken&&event.evidence?.playing===true&&
        (state.principleScene.audioAsset?event.evidence.source==='observed-authored-audio'&&event.evidence.assetId===state.principleScene.audioAsset:event.evidence.source==='observed-generated-piper-audio'&&event.evidence.assetId==='generated-piper:'+event.token)&&
        Number.isFinite(event.evidence.elapsedMs)&&event.evidence.elapsedMs>=0&&
        (state.localizedAudioPositionMs===null||event.evidence.elapsedMs>=state.localizedAudioPositionMs)&&
        Number.isInteger(event.level)&&event.level>=0&&event.level<=255)
        patch={localizedAudioPositionMs:event.evidence.elapsedMs,observedAudioLevel:event.level,observedSpeechPose:event.level>20?'viseme-open':'viseme-closed'};
      break;
    case 'PRINCIPLE_SPEECH_ENDED':
      if(state.track==='principles'&&state.speaking&&event.token===state.speechToken&&
        event.evidence?.type==='principle-media-ended'&&
        (state.principleScene.audioAsset?event.evidence.kind==='authored'&&event.evidence.assetId===state.principleScene.audioAsset:event.evidence.kind==='piper'&&event.evidence.assetId==='generated-piper:'+event.token))
        patch={speaking:false,speechStatus:'completed',observedSpeechPose:null,observedAudioLevel:0,
          principleScene:Object.freeze({...state.principleScene,delivery:'spoken'})};
      break;
    case 'PRINCIPLE_ACTION':
      if(state.track==='principles'&&state.speechStatus==='completed'&&principleAction(state)&&
         event.generation===state.principleScene.generation){
        const next=PRINCIPLES[state.principleScene.cue].next;
        if(next!==null)patch={principleScene:requestPrincipleScene(state.principleScene,next)};
      }
      break;
    case 'INFERENCE_STARTED':
      if(event.token===state.speechToken&&state.nameDecision==='provided'&&
         state.nameSynthesisStatus==='generating'&&state.inferenceStatus==='idle')
        patch={inferenceStatus:'active'};
      break;
    case 'INFERENCE_FINISHED':
      if(event.token===state.speechToken&&state.inferenceStatus==='active')
        patch={inferenceStatus:'idle'};
      break;
    case 'IDLE_FRAME_OBSERVED':
      if(state.renderStatus==='observed'&&
         event.evidence?.type==='observed-animation-frame'&&
         Number.isFinite(event.evidence.elapsedMs)&&event.evidence.elapsedMs>=0){
        patch={bloomMotion:ribbonFlowAt(event.evidence.elapsedMs,
          event.evidence.reducedMotion===true),
          flowPhase:event.evidence.reducedMotion===true?0:
            event.evidence.elapsedMs/1000};
      }
      break;
    case 'BROWSER_LANGUAGE_OBSERVED':
      if(state.phase==='dormant'&&state.languageStatus==='unobserved'&&
         event.evidence?.type==='browser-language-observed'&&
         typeof event.evidence.locale==='string'){
        let locale=null;
        try{locale=Intl.getCanonicalLocales(event.evidence.locale)[0];}catch{}
        if(locale){
          const english=locale.split('-')[0].toLowerCase()==='en';
          patch={browserLocale:locale,presentationLocale:english?locale:null,
            languageStatus:english?'qualified':'unavailable'};
        }
      }
      break;
    case 'LOCALIZED_NARRATION_FAILED':
      if(state.phase==='dormant'&&state.languageStatus==='unavailable'&&
         event.locale===state.browserLocale&&
         typeof event.reason==='string')
        patch={languageStatus:'failed',languageFailureReason:event.reason.slice(0,280)};
      break;
    case 'LOCALIZED_NARRATION_READY':
      if(state.phase==='dormant'&&state.languageStatus==='unavailable'&&
         event.locale===state.browserLocale&&event.tracks&&
         ['asking-name','after-name'].every(track=>
           Array.isArray(event.tracks[track])&&
           event.tracks[track].length===OPENING_TRACKS[track].length&&
           event.tracks[track].every((segment,i)=>
             typeof segment.text==='string'&&segment.text.trim()&&
             segment.phase===OPENING_TRACKS[track][i].phase))&&
         typeof event.nameLine==='function')
        patch={presentationLocale:event.locale,languageStatus:'qualified',
          localizedTracks:event.tracks,localizedNameLine:null};
      break;
    case 'LOCALIZED_NAME_LINE_READY':
      if(state.nameDecision==='provided'&&
         event.token===state.speechToken&&typeof event.text==='string'&&
         event.text.includes(state.visitorName))
        patch={localizedNameLine:event.text};
      break;
    case 'LOCALIZED_AUDIO_FRAME_OBSERVED':
      if(state.localizedTracks&&state.speechStatus==='speaking'&&
         event.token===state.speechToken&&
         event.evidence?.type==='localized-pcm-clock-observed'&&
         event.evidence.playing===true&&
         Number.isFinite(event.evidence.elapsedMs)&&event.evidence.elapsedMs>=0&&
         (state.localizedAudioPositionMs===null||
          event.evidence.elapsedMs>=state.localizedAudioPositionMs)&&
         Number.isInteger(event.evidence.level)&&
         event.evidence.level>=0&&event.evidence.level<=255)
        patch={localizedAudioPositionMs:event.evidence.elapsedMs,
          observedAudioLevel:event.evidence.level,
          observedSpeechPose:event.evidence.level>20?'viseme-open':'viseme-closed'};
      break;
    case 'LOCALIZED_CLIP_ENDED':
      if(state.localizedTracks&&state.speechStatus==='speaking'&&
         event.token===state.speechToken&&
         event.evidence?.type==='localized-pcm-ended-observed'&&
         event.evidence.source==='observed-generated-piper-audio'&&
         event.evidence.assetId==='generated-piper:'+state.speechToken&&
         Number.isInteger(event.evidence.cueIndex)&&
         event.evidence.cueIndex===state.cueIndex&&
         event.evidence.cueIndex===state.localizedCompletedCue+1)
        patch={localizedCompletedCue:event.evidence.cueIndex};
      break;
    case 'LOCALIZED_CUE_OBSERVED':
      if(state.localizedTracks&&state.speechStatus==='speaking'&&
         event.token===state.speechToken&&
         event.evidence?.type==='localized-pcm-cue-playing'&&
         Number.isInteger(event.evidence.cueIndex)&&
         event.evidence.cueIndex>=state.cueIndex&&
         (event.evidence.cueIndex===0||
          state.localizedCompletedCue===event.evidence.cueIndex-1)&&
         event.evidence.cueIndex<OPENING_TRACKS[state.track].length){
        const segment=OPENING_TRACKS[state.track][event.evidence.cueIndex];
        patch={cueIndex:event.evidence.cueIndex,phase:segment.phase,
          localizedAudioPositionMs:null,observedSpeechPose:null,observedAudioLevel:0};
      }
      break;
    case 'RENDER_STARTED':
      if(state.renderStatus==='uninitialized')patch={renderStatus:'initializing'};
      break;
    case 'RENDER_OBSERVED':
      if(state.renderStatus==='initializing'&&
        event.evidence?.type==='webgl-pixel-observed'&&
        event.evidence.nonBackgroundPixel===true&&
        event.evidence.drawCalls>=2)
        patch={renderStatus:'observed',renderEvidence:Object.freeze({
          type:event.evidence.type,drawCalls:event.evidence.drawCalls,
          nonBackgroundPixel:true
        })};
      break;
    case 'RENDER_FAILED':
      if(state.renderStatus!=='failed'&&typeof event.reason==='string')
        patch={renderStatus:'failed',renderEvidence:null,
          renderFailure:event.reason.slice(0,240),
          ...(['pending','speaking'].includes(state.speechStatus)?{
            speaking:false,speechStatus:'failed',observedSpeechPose:null,
            observedAudioLevel:0,inferenceStatus:'idle',
            speechFailureReason:'Required rendered presence was lost'
          }:{})};
      break;
    case 'VOICE_AVAILABLE':
      if(state.phase==='dormant'&&state.renderStatus!=='failed'&&
         (event.value===false||state.languageStatus==='qualified'))
        patch={voiceSupported:event.value===true};
      break;
    case 'ACTIVATE':
      if(state.phase==='dormant'&&state.renderStatus==='observed'&&state.voiceSupported===true&&state.languageStatus==='qualified')
        patch={phase:'asking-name',track:'asking-name',cueIndex:0,resumeCueIndex:null,enteredAt:when,
          speaking:false,speechStatus:'pending',speechToken:state.speechToken+1,
          playbackPositionMs:null,generatedPositionMs:null,envelopePositionMs:null,localizedAudioPositionMs:null,localizedCompletedCue:-1,
          observedSpeechPose:null,observedAudioLevel:0,nameAudioCompleted:false,nameAudioPlaying:false,
          nameSynthesisStatus:'not-requested',nameInsertionStatus:'not-requested',nameSlotObserved:false,nameSeamHeld:false,authoredAudioEnded:false};
      break;
    case 'RETRY_SPEECH':
      if(state.track==='principles'&&['failed','unavailable'].includes(state.speechStatus)&&state.renderStatus==='observed'){
        const p=state.principleScene;
        patch=p.text?{speechStatus:'pending',speechToken:state.speechToken+1,speechFailureReason:null,localizedAudioPositionMs:null,principleScene:Object.freeze({...p,delivery:'requested-speech'})}:
          {speechStatus:'completed',speechFailureReason:null,principleScene:Object.freeze({...p,delivery:'preparing-speech'})};
        break;
      }
      // A visitor gesture authorizes replay of the same approved track.
      // No automatic retry invents an observed outcome or bypasses WebKit.
      if(['failed','unavailable'].includes(state.speechStatus)&&
         state.track&&state.renderStatus==='observed'&&
         state.voiceSupported===true&&state.languageStatus==='qualified'){
        const first=OPENING_TRACKS[state.track][0];
        patch={phase:first.phase,cueIndex:0,resumeCueIndex:null,enteredAt:when,
          speaking:false,speechStatus:'pending',speechFailureReason:null,
          speechToken:state.speechToken+1,
          playbackPositionMs:null,generatedPositionMs:null,
          envelopePositionMs:null,localizedAudioPositionMs:null,localizedCompletedCue:-1,
          observedSpeechPose:null,observedAudioLevel:0,
          nameAudioCompleted:false,nameAudioPlaying:false,
          nameSynthesisStatus:'not-requested',
          nameInsertionStatus:'not-requested',nameSlotObserved:false,
          nameSeamHeld:false,authoredAudioEnded:false};
      }
      break;
    case 'RESUME_SPEECH':
      if(state.track==='principles'&&state.speechStatus==='interrupted'&&state.renderStatus==='observed'&&state.principleScene.text){
        patch={speechStatus:'pending',speechToken:state.speechToken+1,speechFailureReason:null,localizedAudioPositionMs:null,
          principleScene:Object.freeze({...state.principleScene,delivery:'requested-speech'})};break;
      }
      // A visitor gesture resumes an interrupted, not a failed, delivery.
      // The last established subject is retained; a fresh token requires
      // real playback evidence. Replay a paragraph rather than inventing
      // a word boundary in recorded audio.
      if(state.speechStatus==='interrupted'&&state.track&&
         state.renderStatus==='observed'&&state.voiceSupported===true&&
         state.languageStatus==='qualified'){
        const segments=OPENING_TRACKS[state.track];
        let cue=state.localizedTracks
          ?Math.min(segments.length-1,state.localizedCompletedCue+1)
          :state.cueIndex;
        const nameComplete=state.nameDecision==='provided'&&state.nameAudioCompleted;
        // The name belongs only at the approved seam. If it was not
        // observed complete, re-establish the preceding paragraph first.
        if(state.track===VISITOR_NAME_SLOT.track&&state.nameDecision==='provided'&&
           !nameComplete&&cue>=VISITOR_NAME_SLOT.beforeCueIndex)
          cue=VISITOR_NAME_SLOT.afterCueIndex;
        const visibleCue=Math.min(state.cueIndex,cue);
        patch={phase:segments[visibleCue].phase,cueIndex:visibleCue,
          resumeCueIndex:cue,enteredAt:when,
          speaking:false,speechStatus:'pending',speechFailureReason:null,
          speechToken:state.speechToken+1,playbackPositionMs:null,
          generatedPositionMs:null,envelopePositionMs:null,
          localizedAudioPositionMs:null,
          localizedCompletedCue:state.localizedTracks
            ?Math.min(state.localizedCompletedCue,cue-1):-1,
          observedSpeechPose:null,observedAudioLevel:0,inferenceStatus:'idle',
          nameAudioCompleted:nameComplete,nameAudioPlaying:false,
          nameSynthesisStatus:nameComplete?'ready':'not-requested',
          nameInsertionStatus:nameComplete?'completed':'not-requested',
          nameSlotObserved:nameComplete&&state.nameSlotObserved,
          nameSeamHeld:false,authoredAudioEnded:false};
      }
      break;
    case 'GIVE_NAME':
      if(!nameChoiceReady(state)||typeof event.name!=='string')break;
      {
        const name=event.name.replace(/[\u0000-\u001F\u007F<>]/g,'')
          .trim().replace(/\s+/g,' ').slice(0,48);
        if(name)patch={phase:'welcome',track:'after-name',cueIndex:0,resumeCueIndex:null,
          visitorName:name,nameDecision:'provided',enteredAt:when,
          speaking:false,speechStatus:'pending',speechToken:state.speechToken+1,
          playbackPositionMs:null,generatedPositionMs:null,envelopePositionMs:null,localizedCompletedCue:-1,
          observedSpeechPose:null,observedAudioLevel:0,nameAudioCompleted:false,nameAudioPlaying:false,
          nameSynthesisStatus:'not-requested',nameInsertionStatus:'not-requested',nameSlotObserved:false,nameSeamHeld:false,authoredAudioEnded:false};
      }
      break;
    case 'SKIP_NAME':
      if(nameChoiceReady(state))
        patch={phase:'welcome',track:'after-name',cueIndex:0,resumeCueIndex:null,
          visitorName:null,nameDecision:'skipped',enteredAt:when,
          speaking:false,speechStatus:'pending',speechToken:state.speechToken+1,
          playbackPositionMs:null,generatedPositionMs:null,envelopePositionMs:null,localizedCompletedCue:-1,
          observedSpeechPose:null,observedAudioLevel:0,nameAudioCompleted:false,nameAudioPlaying:false,
          nameSynthesisStatus:'not-requested',nameInsertionStatus:'not-requested',nameSlotObserved:false,nameSeamHeld:false,authoredAudioEnded:false};
      break;
    case 'SPEECH_STARTED':
      if(event.token===state.speechToken&&state.phase!=='dormant'&&
          state.speechStatus==='pending'&&state.renderStatus==='observed'&&
          state.voiceSupported===true&&state.languageStatus==='qualified')
        patch={speaking:true,speechStatus:'speaking'};
      break;
    case 'GENERATED_VISEME_OBSERVED':
      {
        const proof=event.evidence;
        if(state.nameDecision!=='provided'||!state.nameAudioPlaying||
          state.speechStatus!=='speaking'||event.token!==state.speechToken||
          proof?.type!=='generated-viseme-audio-observed'||
          proof.source!=='observed-generated-heart-audio'||
          proof.voiceId!=='af_heart'||proof.playing!==true||
          proof.assetId!=='generated-heart:'+state.speechToken||
          !Number.isFinite(proof.elapsedMs)||proof.elapsedMs<0||
          (state.generatedPositionMs!==null&&proof.elapsedMs<state.generatedPositionMs)||
          !['viseme-closed','viseme-open','viseme-wide','viseme-round'].includes(proof.pose)||
          !Number.isInteger(proof.level)||proof.level<0||proof.level>255)
          break;
        patch={observedSpeechPose:proof.pose,observedAudioLevel:proof.level,generatedPositionMs:proof.elapsedMs};
      }
      break;
    case 'AUTHORED_ENVELOPE_OBSERVED':
      {
        const proof=event.evidence;
        const expectedTrack=state.phase==='asking-name'?'asking-name':'after-name';
        const expectedSrc='/site/audio/violet-heart-'+expectedTrack+'.mp3';
        if(event.token!==state.speechToken||state.phase==='dormant'||
          state.speechStatus!=='speaking'||
          proof?.type!=='measured-heart-envelope-observed'||
          proof.kind!=='acoustic-intensity-not-phoneme'||
          proof.source!=='observed-authored-audio'||
          proof.playing!==true||proof.assetId!==expectedSrc||
          proof.trackName!==expectedTrack||proof.token!==state.speechToken||
          !Number.isFinite(proof.elapsedMs)||proof.elapsedMs<0||
          (state.envelopePositionMs!==null&&proof.elapsedMs<state.envelopePositionMs)||
          !Number.isInteger(proof.level)||proof.level<0||proof.level>255||
          !['viseme-closed','viseme-open','viseme-wide'].includes(proof.pose))
          break;
        patch={observedSpeechPose:proof.pose,observedAudioLevel:proof.level,envelopePositionMs:proof.elapsedMs};
      }
      break;
    case 'NAME_SYNTHESIS_STARTED':
      if(event.token===state.speechToken&&state.nameDecision==='provided'&&
         state.nameSynthesisStatus==='not-requested')
        patch={nameSynthesisStatus:'generating',nameInsertionStatus:'waiting'};
      break;
    case 'NAME_SYNTHESIS_READY':
      if(event.token===state.speechToken&&state.nameDecision==='provided'&&
         state.nameSynthesisStatus==='generating'&&
         ['pending','speaking'].includes(state.speechStatus))
        patch={nameSynthesisStatus:'ready'};
      break;
    case 'NAME_SYNTHESIS_FAILED':
      // The prerecorded Heart presentation is independently qualified.
      // A failed optional on-device name model cannot revoke real narration.
      if(event.token===state.speechToken&&state.nameDecision==='provided'&&
         state.nameSynthesisStatus==='generating'&&
         ['pending','speaking'].includes(state.speechStatus))
        patch={nameSynthesisStatus:'failed',nameInsertionStatus:'unavailable',
          nameSeamHeld:false,observedSpeechPose:null};
      break;
    case 'NAME_SLOT_OBSERVED':
      if(event.token===state.speechToken&&state.nameDecision==='provided'&&
         state.track===VISITOR_NAME_SLOT.track&&state.speechStatus==='speaking'&&
         (state.cueIndex>=VISITOR_NAME_SLOT.beforeCueIndex||
           (state.localizedTracks&&
            state.cueIndex===VISITOR_NAME_SLOT.beforeCueIndex-1&&
            event.evidence?.type==='localized-name-slot-boundary-observed'))&&
         ['authored-name-slot-boundary-observed','localized-name-slot-boundary-observed']
           .includes(event.evidence?.type)&&
         (event.evidence.type!=='localized-name-slot-boundary-observed'||
           state.localizedTracks!==null)&&
         event.evidence.cueIndex===VISITOR_NAME_SLOT.beforeCueIndex&&
         state.nameInsertionStatus==='waiting')
        patch={nameSlotObserved:true};
      break;
    case 'NAME_SEAM_HELD':
      if(event.token===state.speechToken&&state.nameDecision==='provided'&&
         state.nameSlotObserved&&state.nameInsertionStatus==='waiting'&&
         !state.nameSeamHeld&&event.evidence?.type==='authored-media-paused-at-name-seam')
        patch={nameSeamHeld:true,observedSpeechPose:null,observedAudioLevel:0};
      break;
    case 'NAME_INSERTION_REQUESTED':
      if(event.token===state.speechToken&&state.nameDecision==='provided'&&
         state.speechStatus==='speaking'&&state.nameSynthesisStatus==='ready'&&
         state.nameInsertionStatus==='waiting'&&
         ((state.nameSlotObserved&&event.evidence?.type==='authored-paragraph-boundary-observed')||
          (state.nameSlotObserved&&state.localizedTracks&&
           event.evidence?.type==='localized-paragraph-ended-observed')||
          (state.authoredAudioEnded&&event.evidence?.type==='authored-track-ended-observed')))
        patch={nameInsertionStatus:'requested'};
      break;
    case 'AUTHORED_TRACK_ENDED':
      if(event.token===state.speechToken&&state.nameDecision==='provided'&&
         state.speechStatus==='speaking'&&!state.authoredAudioEnded&&
         event.evidence?.type==='authored-track-ended-observed')
        patch={authoredAudioEnded:true};
      break;
    case 'NAME_AUDIO_STARTED':
      if(state.nameDecision==='provided'&&state.speechStatus==='speaking'&&
         state.nameInsertionStatus==='requested'&&event.token===state.speechToken&&
         event.evidence?.type===(state.localizedTracks
           ?'observed-generated-piper-playing':'observed-generated-heart-playing'))
        patch={nameAudioPlaying:true,nameInsertionStatus:'playing',nameSeamHeld:false};
      break;
    case 'NAME_AUDIO_ENDED':
      if(state.nameDecision==='provided'&&
        state.speechStatus==='speaking'&&state.nameInsertionStatus==='playing'&&
        !state.nameAudioCompleted&&
        event.token===state.speechToken&&
        event.evidence?.type===(state.localizedTracks
          ?'observed-generated-piper-ended':'observed-generated-heart-ended')&&
        event.evidence.assetId===(state.localizedTracks
          ?'generated-piper:':'generated-heart:')+state.speechToken)
        patch={nameAudioCompleted:true,nameAudioPlaying:false,nameSeamHeld:false,observedSpeechPose:null,
          nameInsertionStatus:'completed'};
      break;
    case 'SPEECH_CUE_OBSERVED':
      {
        const proof=event.evidence;
        if(event.token!==state.speechToken||state.speechStatus!=='speaking'||
          proof?.type!=='authored-playback-position-observed'||
          proof.source!=='observed-authored-audio'||proof.playing!==true||
          proof.track!==state.track||proof.token!==state.speechToken||
          !Number.isFinite(proof.elapsedMs)||proof.elapsedMs<0||
          (state.playbackPositionMs!==null&&proof.elapsedMs<state.playbackPositionMs)||
          !Number.isSafeInteger(proof.cueIndex)||
          proof.cueIndex<state.cueIndex||
          proof.cueIndex>=OPENING_TRACKS[state.track].length)
          break;
        const segment=OPENING_TRACKS[state.track][proof.cueIndex];
        patch={cueIndex:proof.cueIndex,phase:segment.phase,
          playbackPositionMs:proof.elapsedMs};
      }
      break;
    case 'SPEECH_ENDED':
      if(event.token===state.speechToken&&state.speaking&&
          state.speechStatus==='speaking'&&
          (!state.localizedTracks||
           state.localizedCompletedCue===OPENING_TRACKS[state.track].length-1)&&
          (state.nameDecision!=='provided'||state.nameAudioCompleted)){
        const segments=OPENING_TRACKS[state.track];
        const last=segments.length-1;
        patch={speaking:false,speechStatus:'completed',
          observedSpeechPose:null,cueIndex:last,
          phase:segments[last].phase,
          ...(state.track==='after-name'&&!state.principleScene.requested?{principleScene:requestPrincipleScene(state.principleScene,0)}:{})};
      }
      break;
    case 'SPEECH_FAILED':
      if(event.token===state.speechToken&&state.phase!=='dormant'&&
          !finalSpeechStatuses.has(state.speechStatus))
        patch={speaking:false,speechStatus:'failed',observedSpeechPose:null,
          speechFailureReason:String(event.reason||'Unknown media error').slice(0,280)};
      break;
    case 'SPEECH_UNAVAILABLE':
      if(event.token===state.speechToken&&state.phase!=='dormant'&&
          state.speechStatus==='pending')
        patch={speaking:false,speechStatus:'unavailable',observedSpeechPose:null,
          speechFailureReason:'Required audio transport unavailable'};
      break;
    case 'SPEECH_INTERRUPTED':
      if(event.token===state.speechToken&&state.phase!=='dormant'&&
          ['speaking','pending'].includes(state.speechStatus))
        patch={speaking:false,speechStatus:'interrupted',inferenceStatus:'idle',observedSpeechPose:null,
          speechFailureReason:String(event.reason||'Page or audio interruption').slice(0,280)};
      break;
  }
  if(!patch)return state;
  const next={...state,...patch};
  // The reducer alone authorizes the facial expression. The WebGL renderer
  // consumes this state; it does not choose an expression from its own clock.
  // Independent causal channels: scene frames establish flowing ribbons;
  // observed speech establishes mouth shape only. Neither can overwrite
  // the other's state, including during active Heart playback.
  next.bodyMotionMode='flow';
  next.bloomMotion=event.type==='IDLE_FRAME_OBSERVED'
    ?patch.bloomMotion:state.bloomMotion;
  next.visualExpression=next.nameSeamHeld?'viseme-closed'
    :next.speaking?(next.observedSpeechPose||'talk')
    :next.phase==='asking-name'?'ask':'rest';
  if(!phases.has(next.phase))throw new Error('Illegal opening phase');
  // The same accepted transition establishes the semantic subject. Pending
  // audio, idle frames and renderer activity cannot claim a new subject.
  next.presentation=reconcileOpeningPresentation(state,next,event,cue=>
    next.track==='principles'?next.principleScene.text||'':cue==='visitor-name'
      ?(next.localizedNameLine||VISITOR_NAME_SLOT.text(next.visitorName))
      :openingMessage({...next,cueIndex:cue,nameAudioPlaying:false,nameSeamHeld:false}));
  const established=next.presentation.established;
  const changed=established!==state.presentation.established;
  // A subject established by the actual approved audio can request a visual
  // pose. A drawn contact precedes the illuminated interface; a later audio
  // cue alone cannot establish the power response.
  const visual=next.experienceScene,ref=established?.request.reference;
  let pose=visual.requested;
  if(ref?.track==='after-name'&&Number.isInteger(ref.cue)&&ref.cue>=9&&ref.cue<=13){
    if(!pose)pose='power-contact';
    if(ref.cue>=10&&visual.observed?.pose==='power-contact'&&visual.observed.generation===visual.generation)pose='welcoming';
  }else if(ref?.track==='after-name'&&Number.isInteger(ref.cue)&&ref.cue>=14||next.principleScene.requested)pose=null;
  if(pose!==visual.requested)next.experienceScene=Object.freeze({...visual,requested:pose,generation:visual.generation+1});
  next.context=Object.freeze({
    who:next.nameDecision==='provided'?next.visitorName:'unidentified visitor',
    what:established?.subject.description||state.context.what,
    when:changed?when:state.context.when,
    where:'TNOS public presentation',
    why:'understand TNOS, Workbench and separate MCP server',
    how:changed?event.type:state.context.how,
    extent:established
      ?established.request.reference.track+' / cue '+established.request.reference.cue
      :'not started'
  });
  return Object.freeze(next);
}
export function createOpeningStore(listener){
  let state=initialState;
  return Object.freeze({
    getState:()=>state,
    dispatch(event){
      const next=reduceOpening(state,{...event,at:event.at??performance.now()});
      if(next!==state){
        const previous=state;state=next;listener?.(next,previous,event);
      }
      return state;
    }
  });
}

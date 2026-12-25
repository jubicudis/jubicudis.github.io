import {createOpeningStore,nameChoiceReady} from './opening-state.mjs?v=20261225-recorded-principles-1';
import {VISITOR_NAME_SLOT} from './opening-script.mjs?v=20261108-name-slot-21';
import {createVioletVoiceEngine} from './violet-voice.mjs?v=20261115-source-errors-30';
import {resolveVioletOpeningAudio,validateHeartTimeline,cueAtObservedPosition,
  VIOLET_TIMELINE_URL,VIOLET_HEART_CONTINUATION} from './violet-selected-voice.mjs?v=20261106-name-05';
import {synthesizeHeartName,sampleGeneratedViseme} from './violet-dynamic-name.mjs?v=20261225-recorded-principles-1';
import {HEART_ENVELOPE_URL,validateHeartEnvelope,sampleMeasuredHeartEnvelope}
  from './violet-heart-envelope.mjs';

import {prepareQualifiedTranslator,localizeApprovedOpening}
  from './violet-localization.mjs?v=20261115-language-models-01';
import {createBrowserPiperAdapter,piperVoiceForLocale}
  from './violet-piper-multilingual.mjs?v=20261115-voices-catalogue-02';
import {OPENING_TRACKS,VISITOR_NAME_SLOT as NAME_SLOT}
  from './opening-script.mjs?v=20261108-name-slot-21';

import {establishedOpeningCaption} from './presentation-authority.mjs?v=20261225-recorded-principles-1';

import {PRINCIPLES,principleAction} from './causal-presentation.mjs?v=20261225-recorded-principles-1';
const stage=document.getElementById('environment');
const activate=document.getElementById('violet-activate');
const dialogue=document.getElementById('visitor-dialogue');
const caption=document.getElementById('violet-caption');
const form=document.getElementById('name-form');
const nameInput=document.getElementById('visitor-name');
const skip=document.getElementById('name-skip');
const failure=document.getElementById('render-failure');
const audioFailure=document.getElementById('audio-failure');
const principleControl=document.getElementById('principle-action');
const preparation=document.getElementById('principle-preparation');
let translatedPrinciples=null,principleClips=null;
let scene=null,timeline=null,envelope=null,narrationLoadFailure=null,activeNameAudio=null;
let preparedName=null,nameSynthesisError=null,pendingNameBoundary=null;
let localizedPresentation=null,localizedAdapter=null,localizedFailure=null;
const qualifiedLocalizedOpeningClips=new Map();
let observeAuthoredPosition=null;
let localizedFrameObserver=null;
// State transitions authorize effects; rendering only projects state.
const store=createOpeningStore((state,previous,event)=>{
  render(state,previous,event);
  runAuthorizedEffects(state,previous,event);
});
function authorizedSpeech(token){
  const state=store.getState();
  return state.speechToken===token&&
    ['pending','speaking'].includes(state.speechStatus)&&
    state.renderStatus==='observed'&&state.voiceSupported===true&&
    state.languageStatus==='qualified'&&!document.hidden;
}
function runAuthorizedEffects(state,previous,event){
  if(state.principleScene.delivery==='preparing-speech'&&
     (previous?.principleScene.delivery!=='preparing-speech'||previous?.speechStatus==='failed'))preparePrinciple(state);
  scene?.setInferenceMode?.(state.inferenceStatus==='active');
  if(previous?.speechToken!==state.speechToken&&
     state.speechStatus==='pending'&&authorizedSpeech(state.speechToken)){
    if(state.track==='principles')playPrinciple(state);
    else beginSpeech(state);
  }
  if(['failed','unavailable','interrupted','completed'].includes(state.speechStatus)&&
     previous?.speechStatus!==state.speechStatus){
    if(state.speechStatus!=='completed')voice.cancel('state-revoked-speech');
    localizedFrameObserver=null;
    observeAuthoredPosition=null;
  }
}
const observedBrowserLocale=(navigator.languages||[])
  .find(value=>typeof value==='string'&&value.trim())||
  navigator.language||'en-US';
const canonicalBrowserLocale=observedBrowserLocale.split('@')[0].replace(/_/g,'-');
store.dispatch({type:'BROWSER_LANGUAGE_OBSERVED',
  evidence:{type:'browser-language-observed',locale:canonicalBrowserLocale}});
const voice=createVioletVoiceEngine();

async function preparePrinciple(state){
  const p=state.principleScene,localized=state.browserLocale?.split('-')[0]!=='en';
  try{
    const line=localized?translatedPrinciples?.[p.cue]:PRINCIPLES[p.cue];
    if(!line)throw new Error('Localized continuation is unavailable');
    if(!localized&&!principleClips){
      const response=await fetch('/site/audio/heart-principles.json',{cache:'no-cache'});
      if(!response.ok)throw new Error('Heart continuation media metadata unavailable');
      const data=await response.json();
      if(data.version!==1||data.source!=='inventor-principles-v1'||data.voiceId!=='af_heart'||data.clips?.length!==PRINCIPLES.length)
        throw new Error('Heart continuation metadata does not match the narrative');
      principleClips=Object.freeze(data.clips.map((clip,i)=>{
        if(clip.index!==i||clip.text!==PRINCIPLES[i].text||clip.src!=='/site/audio/violet-heart-principle-'+i+'.mp3'||
          !/^[a-f0-9]{64}$/.test(clip.sha256)||!Number.isFinite(clip.durationMs)||clip.durationMs<=0||
          clip.windowMs!==40||!Array.isArray(clip.levels)||!clip.levels.length||
          !clip.levels.every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw new Error('Unqualified recorded Heart continuation cue '+i);
        return Object.freeze({...clip,levels:Object.freeze(clip.levels)});
      }));
    }
    if(store.getState().principleScene.generation!==p.generation)return;
    store.dispatch({type:'PRINCIPLE_TEXT_READY',generation:p.generation,text:line.text,action:line.action,
      audioAsset:localized?null:principleClips[p.cue].src});
  }catch(error){store.dispatch({type:'PRINCIPLE_TEXT_FAILED',generation:p.generation,reason:String(error?.message||error)});}
}
async function playPrinciple(state){
  const token=state.speechToken,kind=state.browserLocale?.split('-')[0]==='en'?'authored':'piper';
  try{
    if(kind==='authored'){
      const clip=principleClips?.[state.principleScene.cue];
      if(!clip||clip.src!==state.principleScene.audioAsset||clip.text!==state.principleScene.text)throw new Error('Selected Heart recording is unavailable');
      const onPosition=observation=>{
        if(!authorizedSpeech(token)||observation?.source!=='observed-authored-audio'||observation.assetId!==clip.src||!observation.playing)return;
        const level=clip.levels[Math.min(clip.levels.length-1,Math.floor(observation.elapsedMs/clip.windowMs))];
        if(Number.isInteger(level))store.dispatch({type:'PRINCIPLE_AUDIO_FRAME',token,evidence:observation,level});
      };
      localizedFrameObserver=onPosition;
      voice.playAuthored({src:clip.src,token,onPosition,emit:event=>{
        if(!authorizedSpeech(token))return;
        if(event.type==='SPEECH_STARTED')store.dispatch({type:'PRINCIPLE_SPEECH_STARTED',token,source:'observed-authored-audio',assetId:clip.src});
        else if(event.type==='SPEECH_ENDED')store.dispatch({type:'PRINCIPLE_SPEECH_ENDED',token,evidence:{type:'principle-media-ended',kind:'authored',assetId:clip.src}});
        else if(['SPEECH_INTERRUPTED','SPEECH_FAILED','SPEECH_UNAVAILABLE'].includes(event.type))store.dispatch(event);
      }});
      return;
    }
    const generated=await localizedAdapter.synthesize(state.principleScene.text);
    if(!authorizedSpeech(token))return;
    const onPosition=observation=>{
      if(!authorizedSpeech(token)||observation?.source!=='observed-generated-piper-audio'||!observation.playing)return;
      const start=Math.min(generated.pcm.length-1,Math.floor(observation.elapsedMs*generated.sampleRate/1000));
      const end=Math.min(generated.pcm.length,start+Math.max(1,Math.floor(generated.sampleRate*.02)));
      let sum=0;for(let i=start;i<end;i++)sum+=generated.pcm[i]*generated.pcm[i];
      const level=Math.min(255,Math.round(Math.sqrt(sum/(end-start))*255));
      store.dispatch({type:'PRINCIPLE_AUDIO_FRAME',token,evidence:observation,level});
    };
    localizedFrameObserver=onPosition;
    voice.playGenerated({wav:generated.wav,token,sourceKind:'piper',onPosition,
      emit:event=>{
        if(!authorizedSpeech(token))return;
        if(event.type==='SPEECH_STARTED')store.dispatch({type:'PRINCIPLE_SPEECH_STARTED',token,source:'observed-generated-piper-audio',assetId:'generated-piper:'+token});
        else if(['SPEECH_INTERRUPTED','SPEECH_FAILED','SPEECH_UNAVAILABLE'].includes(event.type))store.dispatch(event);
      },
      onEnded:()=>{if(authorizedSpeech(token))store.dispatch({type:'PRINCIPLE_SPEECH_ENDED',token,evidence:{type:'principle-media-ended',kind:'piper',assetId:'generated-piper:'+token}});}
    });
  }catch(error){if(authorizedSpeech(token))store.dispatch({type:'SPEECH_FAILED',token,reason:String(error?.message||error)});}
}

async function playLocalizedTrack(state){
  const token=state.speechToken,track=state.track;
  const segments=localizedPresentation.tracks[track];
  const visitorName=state.visitorName;
  try{
    for(let i=state.resumeCueIndex??0;i<segments.length;i++){
      if(!authorizedSpeech(token))return;
      // The name is a separate synthesized line at the approved seam.
      if(track==='after-name'&&i===NAME_SLOT.beforeCueIndex&&visitorName&&
         !store.getState().nameAudioCompleted){
        const line=localizedPresentation.nameLine(visitorName);
        store.dispatch({type:'LOCALIZED_NAME_LINE_READY',token,text:line});
        store.dispatch({type:'NAME_SYNTHESIS_STARTED',token});
        // The preceding localized cue finished on the real media 'ended'
        // event before this insertion is requested.
        store.dispatch({type:'NAME_SLOT_OBSERVED',token,
          evidence:{type:'localized-name-slot-boundary-observed',cueIndex:i}});
        // Synthesis readiness is observed after actual PCM generation.
        // Playback evidence is established independently. The
        // localized name slot is observed only when the generated PCM plays.
        await playLocalizedClip(line,token,{name:true,nameCueIndex:i});
      }
      await playLocalizedClip(segments[i].text,token,{cueIndex:i});
    }
    if(store.getState().speechToken===token&&
       store.getState().speechStatus==='speaking')
      store.dispatch({type:'SPEECH_ENDED',token});
  }catch(error){
    if(!authorizedSpeech(token))return;
    localizedFailure=String(error?.message||error);
    localizedFrameObserver=null;
    voice.cancel('localized-narration-failed');
    store.dispatch({type:'SPEECH_FAILED',token,reason:localizedFailure});
  }
}
async function playLocalizedClip(text,token,{cueIndex=null,name=false,nameCueIndex=null}={}){
  // Each track begins with PCM genuinely synthesized before activation.
  // Reuse its verified buffer synchronously on a visitor gesture, including
  // replays, rather than trying to open a new audio session after inference.
  const verifiedOpening=qualifiedLocalizedOpeningClips.get(text);
  const generated=verifiedOpening||await localizedAdapter.synthesize(text);
  if(!authorizedSpeech(token))
    throw new Error('Localized narration session interrupted');
  if(name){
    store.dispatch({type:'NAME_SYNTHESIS_READY',token});
    store.dispatch({type:'NAME_INSERTION_REQUESTED',token,
      evidence:{type:'localized-paragraph-ended-observed'}});
  }
  await new Promise((resolve,reject)=>{
    let started=false,cueObserved=false;
    const onPosition=observation=>{
      if(!authorizedSpeech(token)||!observation?.playing||
         observation.source!=='observed-generated-piper-audio')return;
      if(!cueObserved&&Number.isInteger(cueIndex)){
        cueObserved=true;
        store.dispatch({type:'LOCALIZED_CUE_OBSERVED',token,
          evidence:{type:'localized-pcm-cue-playing',cueIndex}});
      }
      const start=Math.min(generated.pcm.length-1,
        Math.floor(observation.elapsedMs*generated.sampleRate/1000));
      const end=Math.min(generated.pcm.length,start+
        Math.max(1,Math.floor(generated.sampleRate*.02)));
      let sum=0;
      for(let i=start;i<end;i++)sum+=generated.pcm[i]*generated.pcm[i];
      const level=Math.min(255,Math.round(Math.sqrt(sum/(end-start))*255));
      const current=store.getState();
      if(current.localizedAudioPositionMs===observation.elapsedMs&&
         current.observedAudioLevel===level)return;
      store.dispatch({type:'LOCALIZED_AUDIO_FRAME_OBSERVED',token,
        evidence:{type:'localized-pcm-clock-observed',playing:true,
          elapsedMs:observation.elapsedMs,level}});
    };
    localizedFrameObserver=onPosition;
    const session=voice.playGenerated({
      wav:generated.wav,token,sourceKind:'piper',
      emit:event=>{
        if(event.type==='SPEECH_INTERRUPTED'){
          reject(new Error('Localized narration interrupted'));
          return;
        }
        if(!authorizedSpeech(token))return;
        if(event.type==='SPEECH_STARTED'){
          started=true;
          store.dispatch(event);
          if(Number.isInteger(cueIndex)){
            cueObserved=true;
            store.dispatch({type:'LOCALIZED_CUE_OBSERVED',token,
              evidence:{type:'localized-pcm-cue-playing',cueIndex}});
          }
          if(name){
            // The insertion boundary is the observed completion of the
            // preceding localized cue, not an invented authored-track event.
            store.dispatch({type:'NAME_AUDIO_STARTED',token,
              evidence:{type:'observed-generated-piper-playing'}});
          }
        }else if(['SPEECH_FAILED','SPEECH_UNAVAILABLE'].includes(event.type)){
          reject(new Error(event.reason||'Localized audio unavailable'));
        }
      },
      onPosition,
      onEnded:()=>{
        if(localizedFrameObserver===onPosition)localizedFrameObserver=null;
        if(!authorizedSpeech(token)){resolve();return;}
        if(name)store.dispatch({type:'NAME_AUDIO_ENDED',token,
          evidence:{type:'observed-generated-piper-ended',assetId:'generated-piper:'+token}});
        else if(Number.isInteger(cueIndex))
          store.dispatch({type:'LOCALIZED_CLIP_ENDED',token,evidence:{
            type:'localized-pcm-ended-observed',source:'observed-generated-piper-audio',
            assetId:'generated-piper:'+token,cueIndex}});
        started?resolve():reject(new Error('Localized audio ended without playing'));
      }
    });
    if(!session){
      if(localizedFrameObserver===onPosition)localizedFrameObserver=null;
      reject(new Error('Localized audio playback unavailable'));
    }
  });
}

function playApprovedTrack(state,{resumeAtMs=0,continueAfterGenerated=false}={}){
  observeAuthoredPosition=null;
  const selected=resolveVioletOpeningAudio(state);
  if(!authorizedSpeech(state.speechToken)||!selected||!timeline)
    throw new Error('No qualified Heart audio for authorized state');
  const source=selected.src;
  const onPosition=observation=>{
    if(!authorizedSpeech(state.speechToken)||observation.assetId!==source||
       observation.source!=='observed-authored-audio'||!observation.playing)return;
    const cue=cueAtObservedPosition(timeline,selected.track,observation.elapsedMs);
    if(!cue)return;
    const currentBefore=store.getState();
    if(cue.index!==currentBefore.cueIndex||
       observation.elapsedMs!==currentBefore.playbackPositionMs)
      store.dispatch({type:'SPEECH_CUE_OBSERVED',token:state.speechToken,
        evidence:{...observation,track:selected.track,cueIndex:cue.index,
          elapsedMs:observation.elapsedMs}});
    // Only the approved paragraph boundary can interrupt the recording.
    // A later cue cannot masquerade as a second name insertion seam.
    if(state.nameDecision!=='provided'||
       cue.index<VISITOR_NAME_SLOT.beforeCueIndex||
       store.getState().nameInsertionStatus!=='waiting')return;
    if(!store.getState().nameSlotObserved)
      store.dispatch({type:'NAME_SLOT_OBSERVED',token:state.speechToken,
        evidence:{type:'authored-name-slot-boundary-observed',
          cueIndex:VISITOR_NAME_SLOT.beforeCueIndex}});
    if(cue.index!==VISITOR_NAME_SLOT.beforeCueIndex)return;
    const seamMs=timeline.tracks[selected.track].cues[cue.index].startMs;
    // The authored timeline, not a coarse Safari sampling instant, owns
    // the insertion point. A late observation authorizes holding the real
    // player, but must never shift the approved line or its continuation.
    if(observation.elapsedMs<seamMs)return;
    const resumeAtMs=seamMs;
    if(voice.holdAuthoredForName(state.speechToken,resumeAtMs)){
      // The first sound after the generated name is exactly cue 8,
      // regardless of how late WebKit delivered its playback observation.
      pendingNameBoundary=resumeAtMs;
      store.dispatch({type:'NAME_SEAM_HELD',token:state.speechToken,
        evidence:{type:'authored-media-paused-at-name-seam'}});
      const current=store.getState();
      if(current.nameSynthesisStatus==='ready')
        requestNameInsertion(current,resumeAtMs,
          'authored-paragraph-boundary-observed');
    }
  };
  observeAuthoredPosition=onPosition;
  voice.playAuthored({
    src:source+'?voice=heart-character-tnos-01',
    token:state.speechToken,startAtMs:resumeAtMs,
    continueAfterGenerated,
    emit:event=>{
      if(!authorizedSpeech(state.speechToken))return;
      if(event.type==='SPEECH_ENDED'&&state.nameDecision==='provided'&&
         !store.getState().nameAudioCompleted&&
         store.getState().nameSynthesisStatus!=='failed'){
        // Reaching the end is not an alternative insertion location.
        // The approved 62.352s seam is the only valid place for the name.
        store.dispatch({type:'AUTHORED_TRACK_ENDED',token:state.speechToken,
          evidence:{type:'authored-track-ended-observed'}});
        store.dispatch({type:'SPEECH_FAILED',token:state.speechToken,
          reason:'Approved visitor-name seam was missed before narration ended'});
        return;
      }
      store.dispatch(event);
    },
    onPosition  });
}

function requestNameInsertion(state,resumeAtMs,evidenceType){
  if(!authorizedSpeech(state.speechToken)||!preparedName||state.nameInsertionStatus!=='waiting'||
     state.nameSynthesisStatus!=='ready')return;
  store.dispatch({type:'NAME_INSERTION_REQUESTED',token:state.speechToken,
    evidence:{type:evidenceType}});
  const authorized=store.getState();
  if(authorized.nameInsertionStatus!=='requested')return;
  const generated=preparedName;
  preparedName=null;
  pendingNameBoundary=null;
  const token=authorized.speechToken;
  activeNameAudio={token,generated};
  const session=voice.playGenerated({
    wav:generated.wav,token,insertAfterAuthored:true,
    emit:event=>store.dispatch(event),
    onPosition:observation=>{
      if(observation?.source==='observed-generated-heart-audio'&&
         observation.playing===true)
        store.dispatch({type:'NAME_AUDIO_STARTED',token,
          evidence:{type:'observed-generated-heart-playing'}});
    },
    onEnded:()=>{
      const observed=store.getState();
      if(!authorizedSpeech(token))return;
      store.dispatch({type:'NAME_AUDIO_ENDED',token,
        evidence:{type:'observed-generated-heart-ended',assetId:'generated-heart:'+token}});
      activeNameAudio=null;
      if(observed.speechStatus==='speaking'){
        if(resumeAtMs===null)
          store.dispatch({type:'SPEECH_ENDED',token});
        else playApprovedTrack(store.getState(),{
          resumeAtMs,continueAfterGenerated:true});
      }
    }
  });
  if(!session){
    store.dispatch({type:'SPEECH_FAILED',token,reason:'required generated Heart playback unavailable'});
  }
}

async function beginSpeech(state){
  if(!authorizedSpeech(state.speechToken))return;
  if(state.localizedTracks&&localizedPresentation&&
     state.presentationLocale===localizedPresentation.locale){
    await playLocalizedTrack(state);
    return;
  }
  // The selected recorded Heart narration begins immediately after the
  // name decision. Synthesis is concurrent, not a silent prerequisite.
  preparedName=null;
  pendingNameBoundary=null;
  nameSynthesisError=null;
  const resumeCue=state.resumeCueIndex;
  const resumeAtMs=resumeCue===null?0:timeline?.tracks[state.track]?.cues[resumeCue]?.startMs;
  if(!Number.isFinite(resumeAtMs)){
    store.dispatch({type:'SPEECH_FAILED',token:state.speechToken,
      reason:'Approved resume paragraph is unavailable'});
    return;
  }
  playApprovedTrack(state,{resumeAtMs});
  if(state.nameDecision!=='provided'||state.nameAudioCompleted||
     !authorizedSpeech(state.speechToken))return;
  const token=state.speechToken;
  store.dispatch({type:'NAME_SYNTHESIS_STARTED',token});
  // The iPhone shares GPU memory with the browser's Heart WASM worker.
  const constrained=/iPhone|iPad|iPod/.test(navigator.userAgent)&&/AppleWebKit/.test(navigator.userAgent);
  if(constrained)store.dispatch({type:'INFERENCE_STARTED',token});
  try{
    const generated=await synthesizeHeartName(state.visitorName);
    const current=store.getState();
    if(current.speechToken!==token||current.nameDecision!=='provided'||
       ['failed','interrupted','completed'].includes(current.speechStatus)||
       document.hidden)return;
    preparedName=generated;
    store.dispatch({type:'NAME_SYNTHESIS_READY',token});
    const ready=store.getState();
    // The approved paragraph seam is held until synthesis is ready.
    // No alternate insertion location is authorized.
    if(pendingNameBoundary!==null&&ready.nameSlotObserved&&
       ready.nameInsertionStatus==='waiting'&&ready.speechStatus==='speaking')
      requestNameInsertion(ready,pendingNameBoundary,
        'authored-paragraph-boundary-observed');
    // Never append the visitor name at the end of the recording.
    // Only the held, timeline-qualified paragraph seam may authorize it.
  }catch(error){
    // The independently observed recorded Heart track must remain audible
    // when the optional on-device pronunciation model cannot initialize.
    // Report the failure; never claim the visitor's name was spoken.
    const current=store.getState();
    if(current.speechToken!==token||current.nameDecision!=='provided')return;
    nameSynthesisError=String(error?.name||'Error')+': '+String(error?.message||error);
    console.error('Selected Heart name synthesis failed',error);
    store.dispatch({type:'NAME_SYNTHESIS_FAILED',token,reason:nameSynthesisError});
    // A named presentation cannot silently become the unnamed recording.
    // Preserve the visitor's WHO and stop the incomplete named path.
    pendingNameBoundary=null;
    preparedName=null;
    store.dispatch({type:'SPEECH_FAILED',token,
      reason:'Named Heart narration unavailable: '+nameSynthesisError});
    voice.cancel('name-synthesis-failed');
  }finally{
    if(constrained)store.dispatch({type:'INFERENCE_FINISHED',token});
  }
}

function observeGeneratedSpeechFrame(){
  const state=store.getState();
  if(!activeNameAudio||activeNameAudio.token!==state.speechToken||
    state.nameDecision!=='provided'||
    state.speechStatus!=='speaking'||voice.activeSource()!=='generated')
    return;
  const observation=voice.sampleGeneratedClock(state.speechToken);
  if(!observation)return;
  const sampled=sampleGeneratedViseme(activeNameAudio.generated,observation);
  // A gap in actual viseme metadata carries a closed mouth, not a fabricated
  // phoneme. Only the observed audio playback clock can drive this expression.
  // Kokoro supplies real PCM but no aligned phoneme labels. Drive the
  // established A2 mouth from observed audio energy instead of inventing
  // viseme timestamps or holding the mouth closed for the entire name.
  let pose=sampled?.pose??null;
  // Read the actual synthesized PCM at the observed playback position.
  // This is the same audio data driving Heart, not an invented animation.
  const generated=activeNameAudio.generated;
  const start=Math.min(generated.pcm.length-1,
    Math.floor(observation.elapsedMs*generated.sampleRate/1000));
  const end=Math.min(generated.pcm.length,start+Math.max(1,Math.floor(generated.sampleRate*.02)));
  let energy=0;
  for(let i=start;i<end;i++)energy+=generated.pcm[i]*generated.pcm[i];
  const level=Math.min(255,Math.round(Math.sqrt(energy/(end-start))*255));
  if(!pose)pose=level<3?'viseme-closed':level<22?'viseme-open':'viseme-wide';
  if(pose===state.observedSpeechPose&&level===state.observedAudioLevel)return;
  store.dispatch({type:'GENERATED_VISEME_OBSERVED',token:state.speechToken,
    evidence:{type:'generated-viseme-audio-observed',
      source:observation.source,voiceId:generated.voiceId,
      assetId:observation.assetId,playing:true,elapsedMs:observation.elapsedMs,
      pose,level}});
}
function observeApprovedSpeechFrame(){
  const state=store.getState();
  if(observeAuthoredPosition&&voice.activeSource()==='authored'&&
     state.nameDecision==='provided'&&state.nameInsertionStatus==='waiting'){
    const observedClock=voice.sampleAuthoredClock(state.speechToken);
    if(observedClock)observeAuthoredPosition(observedClock);
  }
  if(!envelope||state.speechStatus!=='speaking'||
    voice.activeSource()!=='authored')return;
  const observation=voice.sampleAuthoredClock(state.speechToken);
  if(!observation)return;
  const source=state.phase==='asking-name'?'asking-name':'after-name';
  const sampled=sampleMeasuredHeartEnvelope(envelope,source,observation);
  if(!sampled)return;
  // Acoustic energy changes within the same viseme. Suppressing those
  // observations disconnected the existing four-point motion rig from
  // continuous Heart narration.
  if(state.observedSpeechPose===sampled.pose&&
     state.observedAudioLevel===sampled.level)return;
  store.dispatch({
    type:'AUTHORED_ENVELOPE_OBSERVED',
    token:state.speechToken,
    evidence:sampled
  });
}
function observeSpeechFrame(){
  if(store.getState().track==='principles'){
    const token=store.getState().speechToken,source=voice.activeSource();
    const observation=source==='authored'?voice.sampleAuthoredClock(token):source==='generated'?voice.sampleGeneratedClock(token):null;
    if(observation)localizedFrameObserver?.(observation);
    return;
  }
  if(localizedFrameObserver&&voice.activeSource()==='generated'){
    const observation=voice.sampleGeneratedClock(store.getState().speechToken);
    if(observation)localizedFrameObserver(observation);
  }
  observeGeneratedSpeechFrame();
  observeApprovedSpeechFrame();
}
function render(state,previous,event){
  scene?.update(state);
  // Autonomous ribbon-flow frames only propagate the established geometry
  // field. Rewriting captions, forms and accessibility DOM thirty times a
  // second would compete with Safari's WebGL and audio work.
  if(event?.type==='IDLE_FRAME_OBSERVED')return;
  stage.dataset.phase=state.phase;
  stage.dataset.cueIndex=String(state.cueIndex);
  stage.dataset.speechStatus=state.speechStatus;
  stage.dataset.speechPose=state.observedSpeechPose||'';
  stage.dataset.nameAudioCompleted=String(state.nameAudioCompleted);
  stage.dataset.nameSynthesisStatus=state.nameSynthesisStatus;
  stage.dataset.nameInsertionStatus=state.nameInsertionStatus;
  stage.dataset.nameSlotObserved=String(state.nameSlotObserved);
  stage.dataset.nameSeamHeld=String(state.nameSeamHeld);
  stage.dataset.renderStatus=state.renderStatus;
  const recoverable=['failed','unavailable','interrupted'].includes(state.speechStatus);
  activate.disabled=state.renderStatus!=='observed'||state.voiceSupported!==true||
    state.languageStatus!=='qualified';
  activate.hidden=state.phase!=='dormant'&&!recoverable;
  activate.setAttribute('aria-label',recoverable
    ?(state.speechStatus==='interrupted'?'Resume Violet’s presentation':'Replay Violet’s approved narration'):'Activate Violet');
  failure.hidden=state.renderStatus!=='failed';
  if(state.renderStatus==='failed')
    failure.textContent='Violet could not be rendered on this device. '+state.renderFailure;
  const speechFailed=['failed','unavailable','interrupted'].includes(state.speechStatus);
  const englishNarration=state.browserLocale?.split('-')[0]==='en';
  audioFailure.hidden=!(englishNarration&&narrationLoadFailure)&&
    !speechFailed&&!nameSynthesisError&&!localizedFailure&&
    !['unavailable','failed'].includes(state.languageStatus);
  if(!audioFailure.hidden)
    audioFailure.textContent=['unavailable','failed'].includes(state.languageStatus)
      ?(state.languageStatus==='failed'
        ?'Localized narration unavailable for ':'Violet is preparing on-device narration for ')+state.browserLocale+'. '+(state.languageFailureReason||localizedFailure||'The language model is still loading.')
      :localizedFailure?'Localized narration unavailable. '+localizedFailure
      :englishNarration&&narrationLoadFailure
      ?'Heart narration is unavailable. '+narrationLoadFailure
      :speechFailed?'Heart narration '+(state.speechStatus==='interrupted'
        ?'was interrupted.':'could not be played.')+
        (state.speechFailureReason?' '+state.speechFailureReason:'')
      :nameSynthesisError?'Named Heart narration could not be completed. Your name is retained; use Replay Violet to retry this named path. '+nameSynthesisError
      :'';
  dialogue.hidden=state.phase==='dormant';
  if(state.phase==='dormant')return;
  // Captions remain inside the shared presentation, not a separate chat UI.
  stage.dataset.requestedSubject=state.presentation.subject?.id||'';
  stage.dataset.establishedSubject=state.presentation.established?.subject.id||'';
  stage.dataset.presentationRequestStatus=state.presentation.request?.status||'unrequested';
  stage.dataset.experienceSceneRequested=state.experienceScene.requested||'';
  stage.dataset.experienceSceneObserved=state.experienceScene.observed?.pose||'';
  stage.dataset.principleSceneRequested=state.principleScene.requested||'';
  stage.dataset.principleSceneObserved=state.principleScene.observed?.scene||'';
  stage.dataset.principleDelivery=state.principleScene.delivery||'';
  caption.textContent=establishedOpeningCaption(state);
  form.hidden=!nameChoiceReady(state);
  principleControl.hidden=!(state.track==='principles'&&state.speechStatus==='completed'&&principleAction(state));
  if(!principleControl.hidden)principleControl.textContent=state.principleScene.action;
  preparation.hidden=!(state.principleScene.requested&&((state.principleScene.delivery==='awaiting-observation'||state.principleScene.delivery==='preparing-speech'||state.speechStatus==='pending')&&!speechFailed));
  if(!preparation.hidden)preparation.textContent=state.principleScene.delivery==='awaiting-observation'?'': 'Violet is preparing the next explanation…';

}
activate.addEventListener('click',()=>{
  const state=store.getState();
  if(state.renderStatus!=='observed'||state.voiceSupported!==true||
     state.languageStatus!=='qualified')return;
  if(state.speechStatus==='interrupted')
    store.dispatch({type:'RESUME_SPEECH'});
  else if(['failed','unavailable'].includes(state.speechStatus))
    store.dispatch({type:'RETRY_SPEECH'});
  else if(state.phase==='dormant')
    store.dispatch({type:'ACTIVATE'});
});
form.addEventListener('submit',event=>{
  event.preventDefault();
  store.dispatch({type:'GIVE_NAME',name:nameInput.value});
});
skip.addEventListener('click',()=>{
  store.dispatch({type:'SKIP_NAME'});
});
principleControl.addEventListener('click',()=>store.dispatch({type:'PRINCIPLE_ACTION',generation:store.getState().principleScene.generation}));
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  const current=store.getState();
  // Page visibility is actual browser evidence. End the active narration
  // session even between localized clips, when no media element is playing.
  if(['pending','speaking'].includes(current.speechStatus))
    store.dispatch({type:'SPEECH_INTERRUPTED',token:current.speechToken});
  activeNameAudio=null;preparedName=null;localizedFrameObserver=null;
  voice.cancel('page-hidden');
});

// Audio media is checked separately from actual WebGL observation. Loading
// a timeline authorizes requesting speech, never claiming that speech played.
const narrationReady=(async()=>{
  try{
    const [timelineResponse,envelopeResponse]=await Promise.all([
      fetch(VIOLET_TIMELINE_URL,{cache:'no-cache'}),
      fetch(HEART_ENVELOPE_URL,{cache:'no-cache'})
    ]);
    if(!timelineResponse.ok||!envelopeResponse.ok)
      throw new Error('approved Heart speech metadata unavailable');
    const parsed=validateHeartTimeline(await timelineResponse.json());
    const measured=validateHeartEnvelope(await envelopeResponse.json());
    for(const track of ['asking-name','after-name']){
      if(Math.abs(parsed.tracks[track].durationMs-
         measured.tracks[track].durationMs)>80)
        throw new Error('Measured Heart audio does not align with approved narration');
    }
    timeline=parsed;
    envelope=measured;
    if(store.getState().browserLocale?.split('-')[0]==='en')
      store.dispatch({type:'VOICE_AVAILABLE',value:true});
  }catch(error){
    narrationLoadFailure=String(error?.message||error);
    if(store.getState().browserLocale?.split('-')[0]==='en')
      store.dispatch({type:'VOICE_AVAILABLE',value:false});
  }
})();
const localizedReady=(async()=>{
  const locale=store.getState().browserLocale;
  if(!locale||locale.split('-')[0]==='en')return;
  try{
    if(!piperVoiceForLocale(locale))
      throw new Error('No authorized local speech voice for '+locale);
    const translator=await prepareQualifiedTranslator(locale);
    let presentation;
    try {
      presentation=await localizeApprovedOpening(OPENING_TRACKS,NAME_SLOT,translator);
      translatedPrinciples=[];
      for(const line of PRINCIPLES)translatedPrinciples.push(Object.freeze({text:await translator.translate(line.text),action:line.action?await translator.translate(line.action):null}));
      translatedPrinciples=Object.freeze(translatedPrinciples);
    } finally {
      await translator.dispose?.();
    }
    // Translation resources are released before loading the speech model.
    // Both stages must succeed; neither can substitute for the other.
    const adapter=await createBrowserPiperAdapter(locale);
    // Qualified readiness includes the ability to produce actual audible
    // PCM for the first approved cue, not merely loading a model handle.
    for(const track of ['asking-name','after-name']){
      const text=presentation.tracks[track][0].text;
      const firstAudio=await adapter.synthesize(text);
      if(!(firstAudio.wav instanceof ArrayBuffer)||firstAudio.wav.byteLength<=44)
        throw new Error('Localized '+track+' opening produced no playable audio');
      qualifiedLocalizedOpeningClips.set(text,firstAudio);
    }
    localizedPresentation=presentation;
    localizedAdapter=adapter;
    store.dispatch({type:'LOCALIZED_NARRATION_READY',
      locale,tracks:presentation.tracks,nameLine:presentation.nameLine});
    store.dispatch({type:'VOICE_AVAILABLE',value:true});
  }catch(error){
    localizedFailure=String(error?.message||error);
    qualifiedLocalizedOpeningClips.clear();
    store.dispatch({type:'LOCALIZED_NARRATION_FAILED',
      locale,reason:localizedFailure});
    store.dispatch({type:'VOICE_AVAILABLE',value:false});

  }
})();
store.dispatch({type:'RENDER_STARTED'});
try{
  const {createVioletEnvironment}=await import('./violet-environment.mjs?v=20261225-recorded-principles-1');
  scene=await createVioletEnvironment(document.getElementById('world'),{
    onObserved:evidence=>store.dispatch({type:'RENDER_OBSERVED',evidence}),
    onFailure:error=>store.dispatch({type:'RENDER_FAILED',reason:error.message||String(error)}),
    onAudioFrame:observeSpeechFrame,
    onAnimationFrame:evidence=>store.dispatch({type:'IDLE_FRAME_OBSERVED',evidence}),
    onPrincipleObserved:evidence=>store.dispatch({type:'PRINCIPLE_SCENE_OBSERVED',evidence}),
    onExperienceObserved:evidence=>store.dispatch({type:'EXPERIENCE_SCENE_OBSERVED',evidence})
  });
  scene.update(store.getState());
}catch(error){
  store.dispatch({type:'RENDER_FAILED',reason:error?.message||String(error)});
}
await narrationReady;
// Language models continue loading independently; activation is gated by
// observed qualified speech capability, not by an assumed model download.
void localizedReady;
render(store.getState(),store.getState());

// Portals own the video UI. GitHub Pages runs the same game with no ad calls.
let video=null;
export const hasRewardedVideo=()=>video!==null;
function fetchScript(url){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=url;
    script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
}
export async function connectPortal(){
  try{
    const host=location.hostname,ref=document.referrer?new URL(document.referrer).hostname:'';
    const yandex=h=>/(^|\.)(yandex\.(ru|com)|yagames\.(ru|com)|yastatic\.net)$/.test(h);
    if(window.YaGames||yandex(host)||yandex(ref)){
      if(!window.YaGames)await fetchScript('/sdk.js');
      const sdk=await window.YaGames.init();
      sdk.features?.LoadingAPI?.ready();
      if(sdk.adv)video=()=>new Promise(resolve=>{
        let rewarded=false;
        sdk.adv.showRewardedVideo({callbacks:{
          onRewarded:()=>{rewarded=true},onClose:()=>resolve(rewarded),onError:()=>resolve(false)
        }});
      });
    }else if(window.vkBridge||new URLSearchParams(location.search).has('vk_app_id')){
      if(!window.vkBridge)await fetchScript('https://unpkg.com/@vkontakte/vk-bridge@2/dist/browser.min.js');
      const bridge=window.vkBridge;await bridge.send('VKWebAppInit');
      const available=await bridge.send('VKWebAppCheckNativeAds',{ad_format:'reward'});
      if(available.result)video=async()=>!!(await bridge.send('VKWebAppShowNativeAds',{ad_format:'reward'})).result;
    }
  }catch{video=null}
}
export async function watchReward(){
  if(!video)return false;
  try{return await video()}catch{return false}
}

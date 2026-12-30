try{
 var u=$request.url||"";
 if(u.indexOf("adBanner")>-1){$done({response:{status:200,headers:{"Content-Type":"application/json"},body:'{"successful":true,"code":"20000","message":"OK","data":{}}'}});}
 else if(u.indexOf("queryTrafficDiscountInfo")>-1){$done({response:{status:200,headers:{"Content-Type":"application/json"},body:'{}'}});}
 else if(u.indexOf("bottom-bar/assist")>-1){$done({response:{status:200,headers:{"Content-Type":"application/json"},body:'{"successful":false,"code":"40001","message":"AI助手无权限"}'}});}
 else{
  var d=JSON.parse($request.body||"{}");var list=Array.isArray(d.moduleParamList)?d.moduleParamList:[];
  var keep=list.some(function(m){return m&&(m.moduleId==="searcher-base"||m.moduleId==="capsule-word");});
  if(list.length&&!keep){$done({response:{status:200,headers:{"Content-Type":"application/json"},body:'{"code":20000,"msg":"OK","moduleDataList":[]}'}});}
  else{$done({});}
 }
}catch(e){$done({});}

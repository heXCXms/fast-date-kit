const MS_SECOND=1000;
const MS_MINUTE=60000;
const MS_HOUR=3600000;
const MS_DAY=86400000;
const MS_WEEK=604800000;
const _dtfCache=new Map();
const _rtfCache=new Map();
const _MAX_INTL_CACHE=512;
const _BLOCKED_KEYS=new Set(['__proto__','constructor','prototype']);
const _SHORT_WEEKDAYS_EN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function isSafeKey(key){
return!_BLOCKED_KEYS.has(key);
}
function hasOwnKey(obj,key){
return isSafeKey(key)&&Object.prototype.hasOwnProperty.call(obj,key);
}
function pad2(n){
const abs=Math.trunc(Math.abs(n));
return(abs<10?'0':'')+abs;
}
function pad3(n){
const abs=Math.trunc(Math.abs(n));
if(abs<10)return'00'+abs;
if(abs<100)return'0'+abs;
return String(abs);
}
function pad4Year(year){
const sign=year<0?'-':'';
const abs=Math.abs(year);
if(abs<10)return sign+'000'+abs;
if(abs<100)return sign+'00'+abs;
if(abs<1000)return sign+'0'+abs;
return sign+String(abs);
}
function buildLocalDate(
year,
monthIndex,
day,
hour=0,
minute=0,
second=0,
ms=0
){
const d=new Date(year,monthIndex,day,hour,minute,second,ms);
if(year>=0&&year<100)d.setFullYear(year);
return d;
}
function toDate(input){
if(input instanceof Date){
return new Date(input.getTime());
}
if(typeof input==='number'){
return Number.isFinite(input)?new Date(input):new Date(NaN);
}
if(typeof input==='string'){
const trimmed=input.trim();
if(!trimmed)return new Date(NaN);
return new Date(trimmed);
}
if(input!==null&&typeof input==='object'){
if(typeof input.epochMilliseconds==='number'){
return new Date(input.epochMilliseconds);
}
if(typeof input.toInstant==='function'){
const inst=input.toInstant();
if(inst&&typeof inst.epochMilliseconds==='number'){
return new Date(inst.epochMilliseconds);
}
}
if(typeof input.year==='number'&&typeof input.month==='number'&&typeof input.day==='number'){
return buildLocalDate(
input.year,
input.month-1,
input.day,
typeof input.hour==='number'?input.hour:0,
typeof input.minute==='number'?input.minute:0,
typeof input.second==='number'?input.second:0,
typeof input.millisecond==='number'?input.millisecond:0
);
}
}
return new Date(NaN);
}
function isValidRawDate(d){
return d instanceof Date&&!Number.isNaN(d.getTime());
}
function assertValidDate(input,name='date'){
const d=toDate(input);
if(!isValidRawDate(d)){
throw new RangeError(`Invalid ${name}`);
}
return d;
}
function normalizeUnit(unit){
switch(unit){
case'y':
case'yr':
case'year':
case'years':
return'year';
case'q':
case'quarter':
case'quarters':
return'quarter';
case'M':
case'mo':
case'month':
case'months':
return'month';
case'w':
case'week':
case'weeks':
return'week';
case'isoWeek':
return'isoWeek';
case'd':
case'day':
case'days':
return'day';
case'h':
case'hr':
case'hour':
case'hours':
return'hour';
case'm':
case'min':
case'minute':
case'minutes':
return'minute';
case's':
case'sec':
case'second':
case'seconds':
return'second';
case'ms':
case'millisecond':
case'milliseconds':
return'ms';
default:
throw new RangeError(`Unsupported time unit: ${unit}`);
}
}
function getDtf(locale,options){
const safeOpts={};
for(const key of Object.keys(options)){
if(!isSafeKey(key))continue;
const val=options[key];
if(val!==undefined){
(safeOpts)[key]=val;
}
}
const cacheKey=`${locale || ''}|${JSON.stringify(safeOpts)}`;
let fmt=_dtfCache.get(cacheKey);
if(!fmt){
if(_dtfCache.size>=_MAX_INTL_CACHE){
const firstKey=_dtfCache.keys().next().value;
if(firstKey!==undefined)_dtfCache.delete(firstKey);
}
fmt=new Intl.DateTimeFormat(locale,safeOpts);
_dtfCache.set(cacheKey,fmt);
}
return fmt;
}
function getRtf(
locale,
options
){
const safeOpts={};
for(const key of Object.keys(options)){
if(!isSafeKey(key))continue;
const val=options[key];
if(val!==undefined){
(safeOpts)[key]=val;
}
}
const cacheKey=`${locale || ''}|${JSON.stringify(safeOpts)}`;
let fmt=_rtfCache.get(cacheKey);
if(!fmt){
if(_rtfCache.size>=_MAX_INTL_CACHE){
const firstKey=_rtfCache.keys().next().value;
if(firstKey!==undefined)_rtfCache.delete(firstKey);
}
fmt=new Intl.RelativeTimeFormat(locale,safeOpts);
_rtfCache.set(cacheKey,fmt);
}
return fmt;
}
function getZoneParts(date,timeZone){
const fmt=getDtf('en-US',{
timeZone,
year:'numeric',
month:'2-digit',
day:'2-digit',
weekday:'short',
hour:'2-digit',
minute:'2-digit',
second:'2-digit',
hourCycle:'h23',
});
const parts=fmt.formatToParts(date);
let year=0;
let month=1;
let day=1;
let hour=0;
let minute=0;
let second=0;
let weekday=0;
let isBC=false;
for(let i=0;i<parts.length;i++){
const p=parts[i];
switch(p.type){
case'year':
year=Number(p.value);
break;
case'month':
month=Number(p.value);
break;
case'day':
day=Number(p.value);
break;
case'hour':
hour=Number(p.value)%24;
break;
case'minute':
minute=Number(p.value);
break;
case'second':
second=Number(p.value);
break;
case'weekday':{
const idx=_SHORT_WEEKDAYS_EN.indexOf(p.value);
if(idx>=0)weekday=idx;
break;
}
case'era':
if(p.value==='BC'||p.value==='B')isBC=true;
break;
}
}
if(isBC)year=1-year;
return{year,month,day,hour,minute,second,weekday};
}
function getZoneOffsetMs(date,timeZone){
const parts=getZoneParts(date,timeZone);
const utcWall=Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute,parts.second);
if(parts.year>=0&&parts.year<100){
const fixed=new Date(utcWall);
fixed.setUTCFullYear(parts.year);
const utcTrunc=Math.floor(date.getTime()/MS_SECOND)*MS_SECOND;
return fixed.getTime()-utcTrunc;
}
const utcTrunc=Math.floor(date.getTime()/MS_SECOND)*MS_SECOND;
return utcWall-utcTrunc;
}
function formatOffsetMinutes(offsetMinutes,compact=false){
const rounded=Math.round(offsetMinutes);
const sign=rounded>=0?'+':'-';
const abs=Math.abs(rounded);
const hh=Math.floor(abs/60);
const mm=abs%60;
return compact?`${sign}${pad2(hh)}${pad2(mm)}`:`${sign}${pad2(hh)}:${pad2(mm)}`;
}
function daysInMonthNumber(year,month1To12){
const d=new Date(Date.UTC(year,month1To12,0));
if(year>=0&&year<100)d.setUTCFullYear(year);
return d.getUTCDate();
}
function isUtcZoneName(timeZone){
return timeZone==='UTC'||timeZone==='Etc/UTC'||timeZone==='GMT'||timeZone==='Etc/GMT';
}
function resolveWallClockToUTC(
year,
month1To12,
day,
hour,
minute,
second,
ms,
timeZone,
disambiguation='compatible'
){
if(isUtcZoneName(timeZone)){
const utc=new Date(Date.UTC(year,month1To12-1,day,hour,minute,second,ms));
if(year>=0&&year<100)utc.setUTCFullYear(year);
return utc;
}
const wallUtcObj=new Date(Date.UTC(year,month1To12-1,day,hour,minute,second,ms));
if(year>=0&&year<100)wallUtcObj.setUTCFullYear(year);
const wallUtcMs=wallUtcObj.getTime();
const baseOff=getZoneOffsetMs(new Date(wallUtcMs),timeZone);
const offEarlier=getZoneOffsetMs(new Date(wallUtcMs-baseOff-12*MS_HOUR),timeZone);
const offLater=getZoneOffsetMs(new Date(wallUtcMs-baseOff+12*MS_HOUR),timeZone);
const candEarlier=wallUtcMs-offEarlier;
const candLater=wallUtcMs-offLater;
const matchesWall=(utcMs)=>{
const p=getZoneParts(new Date(utcMs),timeZone);
return(
p.year===year&&
p.month===month1To12&&
p.day===day&&
p.hour===hour&&
p.minute===minute&&
p.second===second
);
};
if(candEarlier===candLater){
return new Date(candEarlier);
}
const matchEarlier=matchesWall(candEarlier);
const matchLater=matchesWall(candLater);
if(matchEarlier&&matchLater){
if(disambiguation==='reject'){
throw new RangeError(`Ambiguous wall-clock time in ${timeZone}`);
}
return new Date(disambiguation==='later'?Math.max(candEarlier,candLater):Math.min(candEarlier,candLater));
}
if(matchEarlier)return new Date(candEarlier);
if(matchLater)return new Date(candLater);
if(disambiguation==='reject'){
throw new RangeError(`Non-existent wall-clock time in ${timeZone}`);
}
return new Date(disambiguation==='earlier'?candLater:candEarlier);
}
const _ISO_RE=
/^([+-]?\d{4,6})(?:-(\d{2})(?:-(\d{2}))?)?(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?(?:Z|([+-]\d{2}):?(\d{2}))?$/i;
const _ISO_DUR_RE=
/^([+-])?P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i;
const _PARSE_FMT_TOKEN_RE=
/\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|SSS|A|a|ZZ|Z/g;
const _localeMonthCache=new Map();
function _getLocaleMonths(locale='en-US'){
let entry=_localeMonthCache.get(locale);
if(!entry){
const long=[];
const short=[];
const lFmt=getDtf(locale,{month:'long',timeZone:'UTC'});
const sFmt=getDtf(locale,{month:'short',timeZone:'UTC'});
for(let m=0;m<12;m++){
const ref=new Date(Date.UTC(2026,m,15));
long.push(lFmt.format(ref).toLowerCase());
short.push(sFmt.format(ref).toLowerCase());
}
entry={long,short};
if(_localeMonthCache.size>=64){
const first=_localeMonthCache.keys().next().value;
if(first!==undefined)_localeMonthCache.delete(first);
}
_localeMonthCache.set(locale,entry);
}
return entry;
}
function _escapeRegex(str){
return str.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
}
function now(){
return new Date();
}
function utcNow(){
return new Date(Date.now());
}
function parseDate(input){
return toDate(input);
}
function fromUnix(seconds){
return typeof seconds==='number'&&Number.isFinite(seconds)
?new Date(seconds*MS_SECOND)
:new Date(NaN);
}
function fromUnixMs(ms){
return typeof ms==='number'&&Number.isFinite(ms)?new Date(ms):new Date(NaN);
}
function toUnix(input){
const d=toDate(input);
return isValidRawDate(d)?Math.floor(d.getTime()/MS_SECOND):NaN;
}
function toUnixMs(input){
return toDate(input).getTime();
}
function fromISO(iso){
if(typeof iso!=='string')return new Date(NaN);
const trimmed=iso.trim();
const match=_ISO_RE.exec(trimmed);
if(!match)return new Date(NaN);
const year=Number(match[1]);
const month=match[2]?Number(match[2]):1;
const day=match[3]?Number(match[3]):1;
const hasTime=match[4]!==undefined;
const hour=hasTime?Number(match[4]):0;
const minute=match[5]?Number(match[5]):0;
const second=match[6]?Number(match[6]):0;
const ms=match[7]?Number(match[7].slice(0,3).padEnd(3,'0')):0;
if(month<1||month>12||day<1||day>31||hour>23||minute>59||second>59){
return new Date(NaN);
}
const hasZone=/[Zz]$/.test(trimmed)||match[8]!==undefined;
if(!hasTime||hasZone){
let offsetMin=0;
if(match[8]!==undefined){
const offH=Number(match[8]);
const offM=Number(match[9]);
if(Math.abs(offH)>23||offM>59)return new Date(NaN);
offsetMin=offH<0||match[8].startsWith('-')?offH*60-offM:offH*60+offM;
}
const utcCheck=new Date(Date.UTC(year,month-1,day,hour,minute,second,ms));
if(year>=0&&year<100)utcCheck.setUTCFullYear(year);
if(
utcCheck.getUTCFullYear()!==year||
utcCheck.getUTCMonth()!==month-1||
utcCheck.getUTCDate()!==day
){
return new Date(NaN);
}
return new Date(utcCheck.getTime()-offsetMin*60000);
}
const local=buildLocalDate(year,month-1,day,hour,minute,second,ms);
if(
local.getFullYear()!==year||
local.getMonth()!==month-1||
local.getDate()!==day
){
return new Date(NaN);
}
return local;
}
function toISO(input){
return assertValidDate(input).toISOString();
}
function parseFormat(
input,
pattern,
timeZone,
disambiguation='compatible',
locale='en-US'
){
if(typeof input!=='string'||typeof pattern!=='string'||!input.trim()||!pattern){
return new Date(NaN);
}
const tokens=[];
let regexStr='^';
let lastIndex=0;
_PARSE_FMT_TOKEN_RE.lastIndex=0;
let m;
while((m=_PARSE_FMT_TOKEN_RE.exec(pattern))!==null){
if(m.index>lastIndex){
regexStr+=_escapeRegex(pattern.slice(lastIndex,m.index));
}
if(m[1]!==undefined){
regexStr+=_escapeRegex(m[1]);
}else{
const tok=m[0];
tokens.push(tok);
switch(tok){
case'YYYY':regexStr+='(\\d{4})';break;
case'YY':regexStr+='(\\d{2})';break;
case'MMMM':
case'MMM':
regexStr+='([^\\s,\\/\\-]+)';
break;
case'MM':
case'DD':
case'HH':
case'hh':
case'mm':
case'ss':
regexStr+='(\\d{2})';
break;
case'M':
case'D':
case'H':
case'h':
case'm':
case's':
regexStr+='(\\d{1,2})';
break;
case'SSS':regexStr+='(\\d{1,3})';break;
case'A':
case'a':
regexStr+='(AM|PM|am|pm)';
break;
case'Z':regexStr+='(Z|[+-]\\d{2}:\\d{2})';break;
case'ZZ':regexStr+='(Z|[+-]\\d{4})';break;
}
}
lastIndex=m.index+m[0].length;
}
if(lastIndex<pattern.length){
regexStr+=_escapeRegex(pattern.slice(lastIndex));
}
regexStr+='$';
const parsed=new RegExp(regexStr).exec(input.trim());
if(!parsed)return new Date(NaN);
const nowRef=new Date();
let year=nowRef.getFullYear();
let month=1;
let day=1;
let hour24=null;
let hour12=null;
let meridiem=null;
let minute=0;
let second=0;
let ms=0;
let zoneOffsetMin=null;
for(let i=0;i<tokens.length;i++){
const tok=tokens[i];
const val=parsed[i+1];
switch(tok){
case'YYYY':year=Number(val);break;
case'YY':{
const y2=Number(val);
year=y2>=70?1900+y2:2000+y2;
break;
}
case'MMMM':{
const idx=_getLocaleMonths(locale).long.indexOf(val.toLowerCase());
if(idx<0)return new Date(NaN);
month=idx+1;
break;
}
case'MMM':{
const idx=_getLocaleMonths(locale).short.indexOf(val.toLowerCase());
if(idx<0)return new Date(NaN);
month=idx+1;
break;
}
case'MM':
case'M':
month=Number(val);
break;
case'DD':
case'D':
day=Number(val);
break;
case'HH':
case'H':
hour24=Number(val);
break;
case'hh':
case'h':
hour12=Number(val);
break;
case'mm':
case'm':
minute=Number(val);
break;
case'ss':
case's':
second=Number(val);
break;
case'SSS':
ms=Number(val.padEnd(3,'0'));
break;
case'A':
case'a':
meridiem=val.toUpperCase()==='PM'?'PM':'AM';
break;
case'Z':
case'ZZ':{
if(val==='Z'){
zoneOffsetMin=0;
}else{
const clean=val.replace(':','');
const sign=clean.startsWith('-')?-1:1;
const oh=Number(clean.slice(1,3));
const om=Number(clean.slice(3,5));
if(oh>23||om>59)return new Date(NaN);
zoneOffsetMin=sign*(oh*60+om);
}
break;
}
}
}
let hour=0;
if(hour24!==null){
hour=hour24;
}else if(hour12!==null){
if(hour12<1||hour12>12)return new Date(NaN);
hour=meridiem==='PM'?(hour12===12?12:hour12+12):(hour12===12?0:hour12);
}
if(
month<1||
month>12||
day<1||
day>daysInMonthNumber(year,month)||
hour<0||
hour>23||
minute<0||
minute>59||
second<0||
second>59
){
return new Date(NaN);
}
if(zoneOffsetMin!==null){
const utc=new Date(Date.UTC(year,month-1,day,hour,minute,second,ms));
if(year>=0&&year<100)utc.setUTCFullYear(year);
return new Date(utc.getTime()-zoneOffsetMin*60000);
}
if(timeZone){
return resolveWallClockToUTC(year,month,day,hour,minute,second,ms,timeZone,disambiguation);
}
return buildLocalDate(year,month-1,day,hour,minute,second,ms);
}
function parseISODuration(isoDuration){
if(typeof isoDuration!=='string')throw new RangeError('Invalid ISO duration');
const trimmed=isoDuration.trim();
const m=_ISO_DUR_RE.exec(trimmed);
if(!m||trimmed==='P'||trimmed==='+P'||trimmed==='-P'||trimmed.endsWith('T')){
throw new RangeError(`Invalid ISO duration: ${isoDuration}`);
}
const secFloat=m[8]?Number(m[8].replace(',','.')):0;
const seconds=Math.trunc(secFloat);
const ms=Math.round((secFloat-seconds)*1000);
return{
years:m[2]?Number(m[2]):0,
months:m[3]?Number(m[3]):0,
weeks:m[4]?Number(m[4]):0,
days:m[5]?Number(m[5]):0,
hours:m[6]?Number(m[6]):0,
minutes:m[7]?Number(m[7]):0,
seconds,
ms,
negative:m[1]==='-',
};
}
function toISODuration(duration){
if(!duration||typeof duration!=='object')return'PT0S';
const sign=hasOwnKey(duration,'negative')&&duration.negative?'-':'';
const y=hasOwnKey(duration,'years')&&duration.years?`${Math.trunc(duration.years)}Y`:'';
const mo=hasOwnKey(duration,'months')&&duration.months?`${Math.trunc(duration.months)}M`:'';
const w=hasOwnKey(duration,'weeks')&&duration.weeks?`${Math.trunc(duration.weeks)}W`:'';
const d=hasOwnKey(duration,'days')&&duration.days?`${Math.trunc(duration.days)}D`:'';
const h=hasOwnKey(duration,'hours')&&duration.hours?`${Math.trunc(duration.hours)}H`:'';
const mi=hasOwnKey(duration,'minutes')&&duration.minutes?`${Math.trunc(duration.minutes)}M`:'';
const secVal=(hasOwnKey(duration,'seconds')&&duration.seconds?duration.seconds:0)+
(hasOwnKey(duration,'ms')&&duration.ms?duration.ms/1000:0);
const s=secVal?`${Number(secVal.toFixed(3))}S`:'';
const datePart=`${y}${mo}${w}${d}`;
const timePart=`${h}${mi}${s}`;
if(!datePart&&!timePart)return'PT0S';
return`${sign}P${datePart}${timePart ? 'T' + timePart : ''}`;
}
function cloneDate(input){
return toDate(input);
}
function isValidDate(input){
if(input===null||input===undefined||typeof input==='boolean')return false;
if(input instanceof Date)return!Number.isNaN(input.getTime());
if(typeof input==='number'||typeof input==='string'||typeof input==='object'){
return isValidRawDate(toDate(input));
}
return false;
}
function today(){
const d=new Date();
d.setHours(0,0,0,0);
return d;
}
function tomorrow(){
const d=today();
d.setDate(d.getDate()+1);
return d;
}
function yesterday(){
const d=new Date(today().getTime()-MS_DAY);
d.setHours(0,0,0,0);
return d;
}
function toTemporalInstant(input){
const d=assertValidDate(input);
const T=(globalThis).Temporal;
if(!T?.Instant?.fromEpochMilliseconds){
throw new Error('Temporal.Instant is not available in this JavaScript runtime.');
}
return T.Instant.fromEpochMilliseconds(d.getTime());
}
const _FALLBACK_TIMEZONES=[
'UTC',
'America/New_York',
'America/Chicago',
'America/Denver',
'America/Los_Angeles',
'America/Sao_Paulo',
'Europe/London',
'Europe/Paris',
'Europe/Berlin',
'Asia/Dubai',
'Asia/Kolkata',
'Asia/Singapore',
'Asia/Tokyo',
'Australia/Sydney',
'Pacific/Auckland',
];
const _WALL_STR_RE=
/^([+-]?\d{4,6})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/;
let _tzToCountryCache=null;
let _countryToTzsCache=null;
function _ensureCountryMaps(){
if(_tzToCountryCache&&_countryToTzsCache)return;
_tzToCountryCache=new Map();
_countryToTzsCache=new Map();
if(typeof Intl==='undefined'||typeof Intl.Locale!=='function')return;
let dn=null;
try{
if(typeof Intl.DisplayNames==='function'){
dn=new Intl.DisplayNames(['en'],{type:'region'});
}
}catch{
dn=null;
}
const A=65;
for(let i=0;i<26;i++){
for(let j=0;j<26;j++){
const code=String.fromCharCode(A+i,A+j);
try{
if(dn){
const name=dn.of(code);
if(!name||name===code||/Unknown Region/i.test(name))continue;
}
const loc=new Intl.Locale(`und-${code}`)
;
const tzs=typeof loc.getTimeZones==='function'?loc.getTimeZones():undefined;
if(Array.isArray(tzs)&&tzs.length>0){
_countryToTzsCache.set(code,tzs.slice());
for(let k=0;k<tzs.length;k++){
const tz=tzs[k];
if(!_tzToCountryCache.has(tz)){
_tzToCountryCache.set(tz,code);
}
}
}
}catch{
}
}
}
}
function _getRegionDisplayName(countryCode,locale='en'){
try{
if(typeof Intl.DisplayNames==='function'){
return new Intl.DisplayNames([locale],{type:'region'}).of(countryCode)||countryCode;
}
}catch{
}
return countryCode;
}
function _getZoneNamePart(date,timeZone,style,locale){
try{
const parts=getDtf(locale,{timeZone,timeZoneName:style}).formatToParts(date);
for(let i=0;i<parts.length;i++){
if(parts[i].type==='timeZoneName')return parts[i].value;
}
}catch{
}
return timeZone;
}
function toUTC(
date,
fromTimeZone,
disambiguation='compatible'
){
const d=assertValidDate(date);
if(!fromTimeZone||isUtcZoneName(fromTimeZone)){
return new Date(d.getTime());
}
return resolveWallClockToUTC(
d.getFullYear(),
d.getMonth()+1,
d.getDate(),
d.getHours(),
d.getMinutes(),
d.getSeconds(),
d.getMilliseconds(),
fromTimeZone,
disambiguation
);
}
function fromUTC(date,timeZone){
const d=assertValidDate(date);
if(!timeZone){
return new Date(d.getTime());
}
const parts=getZoneParts(d,timeZone);
return buildLocalDate(
parts.year,
parts.month-1,
parts.day,
parts.hour,
parts.minute,
parts.second,
d.getMilliseconds()
);
}
function convertZone(
date,
fromTimeZone,
toTimeZone,
disambiguation='compatible'
){
const utcDate=isUtcZoneName(fromTimeZone)
?assertValidDate(date)
:toUTC(date,fromTimeZone,disambiguation);
if(isUtcZoneName(toTimeZone)){
return new Date(utcDate.getTime());
}
return fromUTC(utcDate,toTimeZone);
}
function parseInZone(
wallClock,
timeZone,
disambiguation='compatible'
){
if(typeof wallClock==='string'){
const m=_WALL_STR_RE.exec(wallClock.trim());
if(!m)throw new RangeError(`Invalid wall-clock string: ${wallClock}`);
const year=Number(m[1]);
const month=Number(m[2]);
const day=Number(m[3]);
const hour=m[4]?Number(m[4]):0;
const minute=m[5]?Number(m[5]):0;
const second=m[6]?Number(m[6]):0;
const ms=m[7]?Number(m[7].padEnd(3,'0')):0;
if(month<1||month>12||day<1||day>daysInMonthNumber(year,month)||hour>23||minute>59||second>59){
throw new RangeError(`Invalid calendar date/time: ${wallClock}`);
}
return resolveWallClockToUTC(year,month,day,hour,minute,second,ms,timeZone,disambiguation);
}
if(wallClock&&typeof wallClock==='object'){
const year=Math.trunc(wallClock.year);
const month=Math.trunc(wallClock.month);
const day=Math.trunc(wallClock.day);
const hour=Math.trunc(wallClock.hour??0);
const minute=Math.trunc(wallClock.minute??0);
const second=Math.trunc(wallClock.second??0);
const ms=Math.trunc(wallClock.ms??0);
if(month<1||month>12||day<1||day>daysInMonthNumber(year,month)||hour>23||minute>59||second>59){
throw new RangeError('Invalid wall-clock parts');
}
return resolveWallClockToUTC(year,month,day,hour,minute,second,ms,timeZone,disambiguation);
}
throw new RangeError('Invalid wallClock input');
}
function getOffsetMinutes(date,timeZone){
const d=assertValidDate(date);
if(!timeZone){
const off=-d.getTimezoneOffset();
return off===0?0:off;
}
if(isUtcZoneName(timeZone))return 0;
return Math.round(getZoneOffsetMs(d,timeZone)/MS_MINUTE);
}
function getOffsetString(date,timeZone,compact=false){
return formatOffsetMinutes(getOffsetMinutes(date,timeZone),compact);
}
function getLocalTimezone(){
return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
}
function isDST(date,timeZone){
const d=assertValidDate(date);
const tz=timeZone||getLocalTimezone();
if(isUtcZoneName(tz))return false;
const year=timeZone?getZoneParts(d,tz).year:d.getFullYear();
let minOff=Infinity;
let maxOff=-Infinity;
for(let m=0;m<12;m++){
const probe=new Date(Date.UTC(year,m,15,12,0,0));
if(year>=0&&year<100)probe.setUTCFullYear(year);
const off=getOffsetMinutes(probe,tz);
if(off<minOff)minOff=off;
if(off>maxOff)maxOff=off;
}
if(minOff===maxOff)return false;
return getOffsetMinutes(d,tz)>minOff;
}
function getDSTTransitions(year,timeZone){
const y=Math.trunc(year);
if(isUtcZoneName(timeZone)){
return{year:y,timeZone,transitions:[],springForward:null,fallBack:null};
}
const yearStart=Date.UTC(y,0,1,0,0,0);
const yearEnd=Date.UTC(y+1,0,1,0,0,0);
const step=7*MS_DAY;
const transitions=[];
let prevMs=yearStart;
let prevOff=getOffsetMinutes(prevMs,timeZone);
for(let curMs=yearStart+step;curMs<=yearEnd+step;curMs+=step){
const bounded=Math.min(curMs,yearEnd);
const curOff=getOffsetMinutes(bounded,timeZone);
if(curOff!==prevOff){
let lo=prevMs;
let hi=bounded;
while(hi-lo>MS_SECOND){
const mid=Math.floor((lo+hi)/2);
if(getOffsetMinutes(mid,timeZone)===prevOff){
lo=mid;
}else{
hi=mid;
}
}
const fromOff=getOffsetMinutes(lo,timeZone);
const toOff=getOffsetMinutes(hi,timeZone);
if(hi<yearEnd&&fromOff!==toOff){
const delta=toOff-fromOff;
transitions.push({
at:new Date(hi),
fromOffsetMinutes:fromOff,
toOffsetMinutes:toOff,
deltaMinutes:delta,
type:delta>0?'spring-forward':'fall-back',
});
}
}
prevMs=bounded;
prevOff=curOff;
if(bounded===yearEnd)break;
}
let springForward=null;
let fallBack=null;
for(let i=0;i<transitions.length;i++){
if(transitions[i].type==='spring-forward'&&!springForward)springForward=transitions[i].at;
if(transitions[i].type==='fall-back'&&!fallBack)fallBack=transitions[i].at;
}
return{year:y,timeZone,transitions,springForward,fallBack};
}
function addInZone(date,amount,unit,timeZone){
const d=assertValidDate(date);
const canonical=normalizeUnit(unit);
if(canonical==='ms')return new Date(d.getTime()+amount);
if(canonical==='second')return new Date(d.getTime()+amount*MS_SECOND);
if(canonical==='minute')return new Date(d.getTime()+amount*MS_MINUTE);
if(canonical==='hour')return new Date(d.getTime()+amount*MS_HOUR);
const p=isUtcZoneName(timeZone)
?{
year:d.getUTCFullYear(),
month:d.getUTCMonth()+1,
day:d.getUTCDate(),
hour:d.getUTCHours(),
minute:d.getUTCMinutes(),
second:d.getUTCSeconds(),
}
:getZoneParts(d,timeZone);
const ms=d.getMilliseconds();
const n=Math.trunc(amount);
if(canonical==='day'||canonical==='week'||canonical==='isoWeek'){
const dayShift=canonical==='day'?n:n*7;
const shifted=new Date(Date.UTC(p.year,p.month-1,p.day+dayShift));
return resolveWallClockToUTC(
shifted.getUTCFullYear(),
shifted.getUTCMonth()+1,
shifted.getUTCDate(),
p.hour,
p.minute,
p.second,
ms,
timeZone,
'compatible'
);
}
const totalMonthsShift=
canonical==='month'?n:canonical==='quarter'?n*3:n*12;
const targetIdx=p.month-1+totalMonthsShift;
const targetYear=p.year+Math.floor(targetIdx/12);
const targetMonth=((targetIdx%12)+12)%12+1;
const targetDay=Math.min(p.day,daysInMonthNumber(targetYear,targetMonth));
return resolveWallClockToUTC(targetYear,targetMonth,targetDay,p.hour,p.minute,p.second,ms,timeZone,'compatible');
}
function subInZone(date,amount,unit,timeZone){
return addInZone(date,-amount,unit,timeZone);
}
function _zoneBoundary(
date,
unit,
timeZone,
weekStartsOn,
isEnd
){
const d=assertValidDate(date);
const canonical=normalizeUnit(unit);
if(canonical==='ms')return d;
const p=isUtcZoneName(timeZone)
?{
year:d.getUTCFullYear(),
month:d.getUTCMonth()+1,
day:d.getUTCDate(),
hour:d.getUTCHours(),
minute:d.getUTCMinutes(),
second:d.getUTCSeconds(),
weekday:d.getUTCDay(),
}
:getZoneParts(d,timeZone);
const disambig=isEnd?'later':'earlier';
let y=p.year;
let m=p.month;
let day=p.day;
let hh=isEnd?23:0;
let mm=isEnd?59:0;
let ss=isEnd?59:0;
const ms=isEnd?999:0;
switch(canonical){
case'year':
m=isEnd?12:1;
day=isEnd?31:1;
break;
case'quarter':{
const qStart=Math.floor((p.month-1)/3)*3+1;
m=isEnd?qStart+2:qStart;
day=isEnd?daysInMonthNumber(y,m):1;
break;
}
case'month':
day=isEnd?daysInMonthNumber(y,m):1;
break;
case'week':
case'isoWeek':{
const startDay=canonical==='isoWeek'?1:weekStartsOn;
const diff=(p.weekday-startDay+7)%7;
const shift=isEnd?6-diff:-diff;
const shifted=new Date(Date.UTC(y,m-1,day+shift));
y=shifted.getUTCFullYear();
m=shifted.getUTCMonth()+1;
day=shifted.getUTCDate();
break;
}
case'day':
break;
case'hour':
hh=p.hour;
break;
case'minute':
hh=p.hour;
mm=p.minute;
break;
case'second':
hh=p.hour;
mm=p.minute;
ss=p.second;
break;
}
return resolveWallClockToUTC(y,m,day,hh,mm,ss,ms,timeZone,disambig);
}
function startOfInZone(
date,
unit,
timeZone,
weekStartsOn=0
){
return _zoneBoundary(date,unit,timeZone,weekStartsOn,false);
}
function endOfInZone(
date,
unit,
timeZone,
weekStartsOn=0
){
return _zoneBoundary(date,unit,timeZone,weekStartsOn,true);
}
function isSameInZone(a,b,unit,timeZone){
return startOfInZone(a,unit,timeZone).getTime()===startOfInZone(b,unit,timeZone).getTime();
}
function startOfDayUTC(date){
const d=toDate(date);
if(Number.isNaN(d.getTime()))return new Date(NaN);
const res=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),0,0,0,0));
if(d.getUTCFullYear()>=0&&d.getUTCFullYear()<100)res.setUTCFullYear(d.getUTCFullYear());
return res;
}
function endOfDayUTC(date){
const d=toDate(date);
if(Number.isNaN(d.getTime()))return new Date(NaN);
const res=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),23,59,59,999));
if(d.getUTCFullYear()>=0&&d.getUTCFullYear()<100)res.setUTCFullYear(d.getUTCFullYear());
return res;
}
function getTimezones(){
const intlAny=Intl;
if(typeof intlAny.supportedValuesOf==='function'){
const zones=intlAny.supportedValuesOf('timeZone');
return zones.includes('UTC')?zones:['UTC',...zones];
}
return _FALLBACK_TIMEZONES.slice();
}
function getCountryTimezones(countryCode){
if(typeof countryCode!=='string'||!/^[A-Za-z]{2}$/.test(countryCode.trim()))return[];
const upper=countryCode.trim().toUpperCase();
_ensureCountryMaps();
const cached=_countryToTzsCache?.get(upper);
if(cached)return cached.slice();
try{
const loc=new Intl.Locale(`und-${upper}`)
;
const tzs=typeof loc.getTimeZones==='function'?loc.getTimeZones():undefined;
return Array.isArray(tzs)?tzs.slice():[];
}catch{
return[];
}
}
function getTimezoneCountry(timeZone,locale='en'){
if(typeof timeZone!=='string'||!timeZone.trim())return null;
_ensureCountryMaps();
let code=_tzToCountryCache?.get(timeZone);
if(!code){
try{
const canonical=getDtf('en-US',{timeZone}).resolvedOptions().timeZone;
code=_tzToCountryCache?.get(canonical);
}catch{
return null;
}
}
if(!code)return null;
return{
countryCode:code,
countryName:_getRegionDisplayName(code,locale),
};
}
function getTimezoneInfo(
timeZone,
date=new Date(),
locale='en-US'
){
const d=assertValidDate(date);
const canonicalTimeZone=isUtcZoneName(timeZone)
?'UTC'
:getDtf('en-US',{timeZone}).resolvedOptions().timeZone;
const parts=isUtcZoneName(timeZone)
?{
year:d.getUTCFullYear(),
month:d.getUTCMonth()+1,
day:d.getUTCDate(),
hour:d.getUTCHours(),
minute:d.getUTCMinutes(),
second:d.getUTCSeconds(),
}
:getZoneParts(d,timeZone);
const offsetMinutes=getOffsetMinutes(d,timeZone);
const offsetString=formatOffsetMinutes(offsetMinutes,false);
const country=isUtcZoneName(timeZone)?null:getTimezoneCountry(timeZone,locale);
const formatted=`${parts.year}-${pad2(parts.month)}-${pad2(parts.day)} ${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`;
return{
timeZone,
canonicalTimeZone,
countryCode:country?country.countryCode:null,
countryName:country?country.countryName:null,
offsetMinutes,
offsetString,
shortName:isUtcZoneName(timeZone)?'UTC':_getZoneNamePart(d,timeZone,'short',locale),
longName:isUtcZoneName(timeZone)?'Coordinated Universal Time':_getZoneNamePart(d,timeZone,'long',locale),
isDST:isDST(d,timeZone),
formatted,
};
}
function listTimezones(date=new Date(),locale='en-US'){
const d=assertValidDate(date);
const zones=getTimezones();
const out=[];
for(let i=0;i<zones.length;i++){
out.push(getTimezoneInfo(zones[i],d,locale));
}
return out;
}
function listCountries(locale='en'){
_ensureCountryMaps();
const out=[];
if(!_countryToTzsCache)return out;
for(const[countryCode,timeZones]of _countryToTzsCache.entries()){
out.push({
countryCode,
countryName:_getRegionDisplayName(countryCode,locale),
timeZones:timeZones.slice(),
});
}
out.sort((a,b)=>a.countryName.localeCompare(b.countryName,locale));
return out;
}
function getMeetingOverlap(
zones,
date=new Date(),
workStartHour=9,
workEndHour=17
){
if(!Array.isArray(zones)||zones.length===0){
return{hasOverlap:false,utcHours:[],windows:[]};
}
const d=assertValidDate(date);
const startUtcMs=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),0,0,0,0);
const validZones=zones.map((z)=>{
if(!isUtcZoneName(z)){
getDtf('en-US',{timeZone:z});
}
return z;
});
const utcHours=[];
const perZoneHours=validZones.map(()=>[]);
for(let h=0;h<24;h++){
const probe=new Date(startUtcMs+h*MS_HOUR);
let allWork=true;
const localHrs=[];
for(let zi=0;zi<validZones.length;zi++){
const z=validZones[zi];
const localHour=isUtcZoneName(z)?probe.getUTCHours():getZoneParts(probe,z).hour;
localHrs.push(localHour);
const inWindow=
workStartHour<=workEndHour
?localHour>=workStartHour&&localHour<workEndHour
:localHour>=workStartHour||localHour<workEndHour;
if(!inWindow){
allWork=false;
break;
}
}
if(allWork){
utcHours.push(h);
for(let zi=0;zi<validZones.length;zi++){
perZoneHours[zi].push(localHrs[zi]);
}
}
}
const windows=validZones.map((tz,zi)=>({
timeZone:tz,
utcHours:utcHours.slice(),
localWindows:perZoneHours[zi].map((hr)=>`${pad2(hr)}:00-${pad2((hr + 1) % 24)}:00`),
}));
return{
hasOverlap:utcHours.length>0,
utcHours,
windows,
};
}
const _TOKEN_RE=
/\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DDD|DD|Do|D|dddd|ddd|dd|HH|H|hh|h|mm|m|ss|s|SSS|WW|W|Q|X|x|zzz|z|A|a|ZZ|Z/g;
function _ordinal(n){
const mod100=n%100;
if(mod100>=11&&mod100<=13)return`${n}th`;
switch(n%10){
case 1:return`${n}st`;
case 2:return`${n}nd`;
case 3:return`${n}rd`;
default:return`${n}th`;
}
}
function _dayOfYearParts(year,month1To12,day){
return Math.round((Date.UTC(year,month1To12-1,day)-Date.UTC(year,0,0))/MS_DAY);
}
function _isoWeekParts(year,month1To12,day){
const utc=new Date(Date.UTC(year,month1To12-1,day));
if(year>=0&&year<100)utc.setUTCFullYear(year);
const dayNum=utc.getUTCDay()||7;
utc.setUTCDate(utc.getUTCDate()+4-dayNum);
const yearStart=new Date(Date.UTC(utc.getUTCFullYear(),0,1));
if(utc.getUTCFullYear()>=0&&utc.getUTCFullYear()<100)yearStart.setUTCFullYear(utc.getUTCFullYear());
return Math.ceil(((utc.getTime()-yearStart.getTime())/MS_DAY+1)/7);
}
function _formatZoneAbbr(date,style,locale,timeZone){
if(timeZone==='UTC')return style==='short'?'UTC':'Coordinated Universal Time';
const parts=getDtf(locale,{timeZone,timeZoneName:style}).formatToParts(date);
for(let i=0;i<parts.length;i++){
if(parts[i].type==='timeZoneName')return parts[i].value;
}
return timeZone||'UTC';
}
function _formatWithParts(
date,
parts,
offsetMinutes,
pattern,
locale,
timeZone
){
const ms=date.getMilliseconds();
const h24=parts.hour;
const h12=h24%12||12;
return pattern.replace(_TOKEN_RE,(token,escaped)=>{
if(escaped!==undefined)return escaped;
switch(token){
case'YYYY':
return pad4Year(parts.year);
case'YY':
return pad2(Math.abs(parts.year)%100);
case'MMMM':
return getDtf(locale,{month:'long',timeZone}).format(date);
case'MMM':
return getDtf(locale,{month:'short',timeZone}).format(date);
case'MM':
return pad2(parts.month);
case'M':
return String(parts.month);
case'DDD':
return String(_dayOfYearParts(parts.year,parts.month,parts.day));
case'DD':
return pad2(parts.day);
case'Do':
return _ordinal(parts.day);
case'D':
return String(parts.day);
case'dddd':
return getDtf(locale,{weekday:'long',timeZone}).format(date);
case'ddd':
return getDtf(locale,{weekday:'short',timeZone}).format(date);
case'dd':
return getDtf(locale,{weekday:'short',timeZone}).format(date).slice(0,2);
case'HH':
return pad2(h24);
case'H':
return String(h24);
case'hh':
return pad2(h12);
case'h':
return String(h12);
case'mm':
return pad2(parts.minute);
case'm':
return String(parts.minute);
case'ss':
return pad2(parts.second);
case's':
return String(parts.second);
case'SSS':
return pad3(ms);
case'WW':
return pad2(_isoWeekParts(parts.year,parts.month,parts.day));
case'W':
return String(_isoWeekParts(parts.year,parts.month,parts.day));
case'Q':
return String(Math.floor((parts.month-1)/3)+1);
case'X':
return String(Math.floor(date.getTime()/MS_SECOND));
case'x':
return String(date.getTime());
case'zzz':
return _formatZoneAbbr(date,'long',locale,timeZone);
case'z':
return _formatZoneAbbr(date,'short',locale,timeZone);
case'A':
return h24<12?'AM':'PM';
case'a':
return h24<12?'am':'pm';
case'Z':
return formatOffsetMinutes(offsetMinutes,false);
case'ZZ':
return formatOffsetMinutes(offsetMinutes,true);
default:
return token;
}
});
}
function format(
date,
pattern='YYYY-MM-DD HH:mm:ss',
locale
){
const d=toDate(date);
if(!isValidRawDate(d))return'Invalid Date';
const parts={
year:d.getFullYear(),
month:d.getMonth()+1,
day:d.getDate(),
hour:d.getHours(),
minute:d.getMinutes(),
second:d.getSeconds(),
weekday:d.getDay(),
};
const offsetMinutes=-d.getTimezoneOffset();
return _formatWithParts(d,parts,offsetMinutes,pattern,locale,undefined);
}
function formatUTC(
date,
pattern='YYYY-MM-DDTHH:mm:ss[Z]',
locale
){
const d=toDate(date);
if(!isValidRawDate(d))return'Invalid Date';
const parts={
year:d.getUTCFullYear(),
month:d.getUTCMonth()+1,
day:d.getUTCDate(),
hour:d.getUTCHours(),
minute:d.getUTCMinutes(),
second:d.getUTCSeconds(),
weekday:d.getUTCDay(),
};
return _formatWithParts(d,parts,0,pattern,locale,'UTC');
}
function formatInZone(
date,
timeZone,
patternOrIntlOpts,
locale
){
const d=toDate(date);
if(!isValidRawDate(d))return'Invalid Date';
if(typeof patternOrIntlOpts==='string'){
const parts=getZoneParts(d,timeZone);
const offsetMinutes=Math.round(getZoneOffsetMs(d,timeZone)/MS_MINUTE);
return _formatWithParts(d,parts,offsetMinutes,patternOrIntlOpts,locale,timeZone);
}
return getDtf(locale,{...(patternOrIntlOpts||{}),timeZone}).format(d);
}
function formatIntl(
date,
options,
locale
){
const d=toDate(date);
if(!isValidRawDate(d))return'Invalid Date';
return getDtf(locale,options||{}).format(d);
}
function relativeTime(
date,
baseDate=new Date(),
locale
){
const d=toDate(date);
const base=toDate(baseDate);
if(!isValidRawDate(d)||!isValidRawDate(base))return'Invalid Date';
const diffMs=d.getTime()-base.getTime();
const absSec=Math.abs(diffMs)/MS_SECOND;
const rtf=getRtf(locale,{numeric:'auto'});
let value;
let unit;
if(absSec<45){
value=Math.round(diffMs/MS_SECOND);
unit='second';
}else if(absSec<2700){
value=Math.round(diffMs/MS_MINUTE);
unit='minute';
}else if(absSec<79200){
value=Math.round(diffMs/MS_HOUR);
unit='hour';
}else{
const absDays=absSec/86400;
if(absDays<7){
value=Math.round(diffMs/MS_DAY);
unit='day';
}else if(absDays<28){
value=Math.round(diffMs/(MS_DAY*7));
unit='week';
}else if(absDays<320){
value=Math.round(diffMs/(MS_DAY*30.436875));
unit='month';
}else{
value=Math.round(diffMs/(MS_DAY*365.2425));
unit='year';
}
}
return rtf.format(value===0?0:value,unit);
}
function humanizeDuration(
ms,
options={}
){
if(!Number.isFinite(ms))return'0 seconds';
const short=options.short===true;
const includeMs=options.includeMs===true;
const largest=typeof options.largest==='number'&&options.largest>0?options.largest:Infinity;
const conjunction=options.conjunction??(short?' ':', ');
const sign=ms<0?'-':'';
let rem=Math.abs(Math.trunc(ms));
if(rem===0)return short?'0s':'0 seconds';
const units=[
['day','d',MS_DAY],
['hour','h',MS_HOUR],
['minute','m',MS_MINUTE],
['second','s',MS_SECOND],
];
if(includeMs)units.push(['millisecond','ms',1]);
const parts=[];
for(let i=0;i<units.length;i++){
const[longName,shortName,size]=units[i];
const count=Math.floor(rem/size);
if(count>0){
rem-=count*size;
parts.push(short?`${count}${shortName}`:`${count} ${longName}${count === 1 ? '' : 's'}`);
if(parts.length>=largest)break;
}
}
if(parts.length===0){
return short?`${rem}ms`:`${rem} millisecond${rem === 1 ? '' : 's'}`;
}
return sign+parts.join(conjunction);
}
function countdown(
targetDate,
nowDate=new Date()
){
const target=toDate(targetDate);
const base=toDate(nowDate);
if(!isValidRawDate(target)||!isValidRawDate(base)){
return{
totalMs:NaN,
days:0,
hours:0,
minutes:0,
seconds:0,
isPast:false,
formatted:'00d 00h 00m 00s',
};
}
const totalMs=target.getTime()-base.getTime();
const isPast=totalMs<0;
let rem=Math.floor(Math.abs(totalMs)/MS_SECOND);
const days=Math.floor(rem/86400);
rem-=days*86400;
const hours=Math.floor(rem/3600);
rem-=hours*3600;
const minutes=Math.floor(rem/60);
const seconds=rem-minutes*60;
const formatted=`${pad2(days)}d ${pad2(hours)}h ${pad2(minutes)}m ${pad2(seconds)}s`;
return{totalMs,days,hours,minutes,seconds,isPast,formatted};
}
function liveRelativeTime(
date,
onUpdate,
options={}
){
const target=toDate(date);
let stopped=false;
let timer;
const getNextDelay=()=>{
if(typeof options.intervalMs==='number'&&options.intervalMs>0){
return options.intervalMs;
}
const base=options.baseDate!==undefined?toDate(options.baseDate):new Date();
const absMs=Math.abs(target.getTime()-base.getTime());
if(absMs<MS_MINUTE)return MS_SECOND;
if(absMs<MS_HOUR)return 15000;
return MS_MINUTE;
};
const emit=()=>{
if(stopped)return;
const base=options.baseDate!==undefined?toDate(options.baseDate):new Date();
onUpdate(relativeTime(target,base,options.locale),new Date(target.getTime()));
};
const scheduleNext=()=>{
if(stopped)return;
timer=setTimeout(()=>{
if(stopped)return;
emit();
scheduleNext();
},getNextDelay());
};
if(options.immediate!==false)emit();
scheduleNext();
return()=>{
stopped=true;
if(timer!==undefined)clearTimeout(timer);
};
}
function liveClock(
onTick,
options={}
){
const pattern=options.pattern??'YYYY-MM-DD HH:mm:ss';
const intervalMs=typeof options.intervalMs==='number'&&options.intervalMs>0?options.intervalMs:MS_SECOND;
let stopped=false;
const tick=()=>{
if(stopped)return;
const current=new Date();
const out=options.timeZone
?formatInZone(current,options.timeZone,pattern,options.locale)
:format(current,pattern,options.locale);
onTick(out,current);
};
if(options.immediate!==false)tick();
const timer=setInterval(tick,intervalMs);
return()=>{
stopped=true;
clearInterval(timer);
};
}
function formatDate(date,timeZone){
return timeZone?formatInZone(date,timeZone,'YYYY-MM-DD'):format(date,'YYYY-MM-DD');
}
function formatTime(date,timeZone){
return timeZone?formatInZone(date,timeZone,'HH:mm:ss'):format(date,'HH:mm:ss');
}
function formatDateTime(date,timeZone){
return timeZone
?formatInZone(date,timeZone,'YYYY-MM-DD HH:mm:ss')
:format(date,'YYYY-MM-DD HH:mm:ss');
}
function formatShort(date,locale){
return formatIntl(date,{dateStyle:'short',timeStyle:'short'},locale);
}
function formatLong(date,locale){
return formatIntl(date,{dateStyle:'long',timeStyle:'medium'},locale);
}
function liveTimezoneList(
onUpdate,
options={}
){
const intervalMs=typeof options.intervalMs==='number'&&options.intervalMs>0?options.intervalMs:MS_SECOND;
const locale=options.locale??'en-US';
let stopped=false;
const targetZones=options.timeZones
?options.timeZones.slice()
:options.countryCode
?getCountryTimezones(options.countryCode)
:null;
const emit=()=>{
if(stopped)return;
const nowDate=new Date();
const rows=targetZones
?targetZones.map((tz)=>getTimezoneInfo(tz,nowDate,locale))
:listTimezones(nowDate,locale);
onUpdate(rows,nowDate);
};
if(options.immediate!==false)emit();
const timer=setInterval(emit,intervalMs);
return()=>{
stopped=true;
clearInterval(timer);
};
}
function formatRange(
start,
end,
options={dateStyle:'medium'},
locale
){
const s=toDate(start);
const e=toDate(end);
if(!isValidRawDate(s)||!isValidRawDate(e))return'Invalid Date';
const fmt=getDtf(locale,options);
const anyFmt=fmt;
if(typeof anyFmt.formatRange==='function'){
return s.getTime()<=e.getTime()?anyFmt.formatRange(s,e):anyFmt.formatRange(e,s);
}
return`${fmt.format(s)} – ${fmt.format(e)}`;
}
function calendarTime(
date,
refDate=new Date(),
locale,
timeZone
){
const d=toDate(date);
const ref=toDate(refDate);
if(!isValidRawDate(d)||!isValidRawDate(ref))return'Invalid Date';
const dp=timeZone
?getZoneParts(d,timeZone)
:{year:d.getFullYear(),month:d.getMonth()+1,day:d.getDate()};
const rp=timeZone
?getZoneParts(ref,timeZone)
:{year:ref.getFullYear(),month:ref.getMonth()+1,day:ref.getDate()};
const dayDiff=Math.round(
(Date.UTC(dp.year,dp.month-1,dp.day)-Date.UTC(rp.year,rp.month-1,rp.day))/MS_DAY
);
const timeStr=getDtf(locale,{timeStyle:'short',timeZone}).format(d);
if(dayDiff===0||dayDiff===1||dayDiff===-1){
const labelRaw=getRtf(locale,{numeric:'auto'}).format(dayDiff,'day');
const label=labelRaw.charAt(0).toUpperCase()+labelRaw.slice(1);
return`${label} at ${timeStr}`;
}
if(dayDiff>1&&dayDiff<7){
const weekday=getDtf(locale,{weekday:'long',timeZone}).format(d);
return`${weekday} at ${timeStr}`;
}
return getDtf(locale,{dateStyle:'medium',timeStyle:'short',timeZone}).format(d);
}
function fromNow(date,locale){
return relativeTime(date,new Date(),locale);
}
function toNow(date,locale){
return relativeTime(new Date(),date,locale);
}
function formatDuration(
input
,
options={}
){
if(typeof input==='number'){
return humanizeDuration(input,options);
}
if(!input||typeof input!=='object')return humanizeDuration(0,options);
const intlAny=Intl
;
const durObj={};
if(input.years)durObj.years=input.years;
if(input.months)durObj.months=input.months;
if(input.weeks)durObj.weeks=input.weeks;
if(input.days)durObj.days=input.days;
if(input.hours)durObj.hours=input.hours;
if(input.minutes)durObj.minutes=input.minutes;
if(input.seconds)durObj.seconds=input.seconds;
const msVal=input.ms??input.milliseconds??0;
if(msVal)durObj.milliseconds=msVal;
if(typeof intlAny.DurationFormat==='function'){
try{
const style=options.style??(options.short?'short':'long');
return new intlAny.DurationFormat(options.locale||'en-US',{style}).format(durObj);
}catch{
}
}
const totalMs=
(input.days||0)*MS_DAY+
(input.weeks||0)*MS_DAY*7+
(input.hours||0)*MS_HOUR+
(input.minutes||0)*MS_MINUTE+
(input.seconds||0)*MS_SECOND+
msVal;
return humanizeDuration(totalMs,options);
}
function _addMonthsClamped(date,totalMonths){
const targetMonthIndex=date.getMonth()+totalMonths;
const year=date.getFullYear()+Math.floor(targetMonthIndex/12);
const month=((targetMonthIndex%12)+12)%12;
const maxDay=daysInMonthNumber(year,month+1);
const day=Math.min(date.getDate(),maxDay);
return buildLocalDate(
year,
month,
day,
date.getHours(),
date.getMinutes(),
date.getSeconds(),
date.getMilliseconds()
);
}
function addYears(date,amount){
const d=assertValidDate(date);
return _addMonthsClamped(d,Math.trunc(amount)*12);
}
function addMonths(date,amount){
const d=assertValidDate(date);
return _addMonthsClamped(d,Math.trunc(amount));
}
function addWeeks(date,amount){
return addDays(date,Math.trunc(amount)*7);
}
function addDays(date,amount){
const d=assertValidDate(date);
d.setDate(d.getDate()+Math.trunc(amount));
return d;
}
function addHours(date,amount){
const d=assertValidDate(date);
return new Date(d.getTime()+amount*MS_HOUR);
}
function addMinutes(date,amount){
const d=assertValidDate(date);
return new Date(d.getTime()+amount*MS_MINUTE);
}
function addSeconds(date,amount){
const d=assertValidDate(date);
return new Date(d.getTime()+amount*MS_SECOND);
}
function addMs(date,amount){
const d=assertValidDate(date);
return new Date(d.getTime()+amount);
}
function _applyDuration(date,duration,sign){
let d=assertValidDate(date);
if(!duration||typeof duration!=='object')return d;
if(hasOwnKey(duration,'years')&&typeof duration.years==='number')d=addYears(d,sign*duration.years);
if(hasOwnKey(duration,'months')&&typeof duration.months==='number')d=addMonths(d,sign*duration.months);
if(hasOwnKey(duration,'weeks')&&typeof duration.weeks==='number')d=addWeeks(d,sign*duration.weeks);
if(hasOwnKey(duration,'days')&&typeof duration.days==='number')d=addDays(d,sign*duration.days);
if(hasOwnKey(duration,'hours')&&typeof duration.hours==='number')d=addHours(d,sign*duration.hours);
if(hasOwnKey(duration,'minutes')&&typeof duration.minutes==='number')d=addMinutes(d,sign*duration.minutes);
if(hasOwnKey(duration,'seconds')&&typeof duration.seconds==='number')d=addSeconds(d,sign*duration.seconds);
const msVal=
hasOwnKey(duration,'ms')&&typeof duration.ms==='number'
?duration.ms
:hasOwnKey(duration,'milliseconds')&&typeof duration.milliseconds==='number'
?duration.milliseconds
:0;
if(msVal!==0)d=addMs(d,sign*msVal);
return d;
}
function subTime(date,duration){
return _applyDuration(date,duration,-1);
}
function startOf(date,unit,weekStartsOn=0){
const d=assertValidDate(date);
const canonical=normalizeUnit(unit);
switch(canonical){
case'year':
return buildLocalDate(d.getFullYear(),0,1,0,0,0,0);
case'quarter':{
const qMonth=Math.floor(d.getMonth()/3)*3;
return buildLocalDate(d.getFullYear(),qMonth,1,0,0,0,0);
}
case'month':
return buildLocalDate(d.getFullYear(),d.getMonth(),1,0,0,0,0);
case'week':
case'isoWeek':{
const startDay=canonical==='isoWeek'?1:weekStartsOn;
const diff=(d.getDay()-startDay+7)%7;
d.setDate(d.getDate()-diff);
d.setHours(0,0,0,0);
return d;
}
case'day':
d.setHours(0,0,0,0);
return d;
case'hour':
d.setMinutes(0,0,0);
return d;
case'minute':
d.setSeconds(0,0);
return d;
case'second':
d.setMilliseconds(0);
return d;
case'ms':
return d;
}
}
function endOf(date,unit,weekStartsOn=0){
const d=assertValidDate(date);
const canonical=normalizeUnit(unit);
switch(canonical){
case'year':
return buildLocalDate(d.getFullYear(),11,31,23,59,59,999);
case'quarter':{
const qEndMonth=Math.floor(d.getMonth()/3)*3+2;
const maxDay=daysInMonthNumber(d.getFullYear(),qEndMonth+1);
return buildLocalDate(d.getFullYear(),qEndMonth,maxDay,23,59,59,999);
}
case'month':{
const maxDay=daysInMonthNumber(d.getFullYear(),d.getMonth()+1);
return buildLocalDate(d.getFullYear(),d.getMonth(),maxDay,23,59,59,999);
}
case'week':
case'isoWeek':{
const startDay=canonical==='isoWeek'?1:weekStartsOn;
const diff=(d.getDay()-startDay+7)%7;
d.setDate(d.getDate()+(6-diff));
d.setHours(23,59,59,999);
return d;
}
case'day':
d.setHours(23,59,59,999);
return d;
case'hour':
d.setMinutes(59,59,999);
return d;
case'minute':
d.setSeconds(59,999);
return d;
case'second':
d.setMilliseconds(999);
return d;
case'ms':
return d;
}
}
function setParts(date,parts){
const d=assertValidDate(date);
if(!parts||typeof parts!=='object')return d;
const year=hasOwnKey(parts,'year')&&typeof parts.year==='number'?Math.trunc(parts.year):d.getFullYear();
const month=
hasOwnKey(parts,'month')&&typeof parts.month==='number'?Math.trunc(parts.month)-1:d.getMonth();
const maxDay=daysInMonthNumber(year,(((month%12)+12)%12)+1);
const day=
hasOwnKey(parts,'day')&&typeof parts.day==='number'
?Math.trunc(parts.day)
:Math.min(d.getDate(),maxDay);
const hour=hasOwnKey(parts,'hour')&&typeof parts.hour==='number'?Math.trunc(parts.hour):d.getHours();
const minute=
hasOwnKey(parts,'minute')&&typeof parts.minute==='number'?Math.trunc(parts.minute):d.getMinutes();
const second=
hasOwnKey(parts,'second')&&typeof parts.second==='number'?Math.trunc(parts.second):d.getSeconds();
const ms=
hasOwnKey(parts,'ms')&&typeof parts.ms==='number'
?Math.trunc(parts.ms)
:hasOwnKey(parts,'millisecond')&&typeof parts.millisecond==='number'
?Math.trunc(parts.millisecond)
:d.getMilliseconds();
return buildLocalDate(year,month,day,hour,minute,second,ms);
}
function clampDate(date,min,max){
const d=assertValidDate(date,'date');
const lo=assertValidDate(min,'min');
const hi=assertValidDate(max,'max');
const minMs=Math.min(lo.getTime(),hi.getTime());
const maxMs=Math.max(lo.getTime(),hi.getTime());
const t=d.getTime();
if(t<minMs)return new Date(minMs);
if(t>maxMs)return new Date(maxMs);
return d;
}
function subYears(date,amount){
return addYears(date,-Math.trunc(amount));
}
function subMonths(date,amount){
return addMonths(date,-Math.trunc(amount));
}
function subWeeks(date,amount){
return addWeeks(date,-Math.trunc(amount));
}
function subDays(date,amount){
return addDays(date,-Math.trunc(amount));
}
function subHours(date,amount){
return addHours(date,-amount);
}
function subMinutes(date,amount){
return addMinutes(date,-amount);
}
function subSeconds(date,amount){
return addSeconds(date,-amount);
}
function subMs(date,amount){
return addMs(date,-amount);
}
function addTime(date,duration){
return _applyDuration(date,duration,1);
}
function lowerBound(date,min){
const d=assertValidDate(date,'date');
const lo=assertValidDate(min,'min');
return d.getTime()<lo.getTime()?lo:d;
}
function upperBound(date,max){
const d=assertValidDate(date,'date');
const hi=assertValidDate(max,'max');
return d.getTime()>hi.getTime()?hi:d;
}
function startOfToday(){
return startOf(new Date(),'day');
}
function endOfToday(){
return endOf(new Date(),'day');
}
function startOfWeek(date=new Date(),weekStartsOn=0){
return startOf(date,'week',weekStartsOn);
}
function endOfWeek(date=new Date(),weekStartsOn=0){
return endOf(date,'week',weekStartsOn);
}
function startOfMonth(date=new Date()){
return startOf(date,'month');
}
function endOfMonth(date=new Date()){
return endOf(date,'month');
}
function startOfYear(date=new Date()){
return startOf(date,'year');
}
function endOfYear(date=new Date()){
return endOf(date,'year');
}
function _compareTime(a,b,unit){
const da=toDate(a);
const db=toDate(b);
if(!isValidRawDate(da)||!isValidRawDate(db))return[NaN,NaN];
if(!unit)return[da.getTime(),db.getTime()];
const canonical=normalizeUnit(unit);
return[startOf(da,canonical).getTime(),startOf(db,canonical).getTime()];
}
function _isLeapYearNum(year){
return(year%4===0&&year%100!==0)||year%400===0;
}
function isBefore(a,b,unit){
const[ta,tb]=_compareTime(a,b,unit);
return ta<tb;
}
function isAfter(a,b,unit){
const[ta,tb]=_compareTime(a,b,unit);
return ta>tb;
}
function isSame(a,b,unit){
const[ta,tb]=_compareTime(a,b,unit);
return!Number.isNaN(ta)&&ta===tb;
}
function isSameDay(a,b){
const da=toDate(a);
const db=toDate(b);
return(
isValidRawDate(da)&&
isValidRawDate(db)&&
da.getFullYear()===db.getFullYear()&&
da.getMonth()===db.getMonth()&&
da.getDate()===db.getDate()
);
}
function isSameMonth(a,b){
const da=toDate(a);
const db=toDate(b);
return(
isValidRawDate(da)&&
isValidRawDate(db)&&
da.getFullYear()===db.getFullYear()&&
da.getMonth()===db.getMonth()
);
}
function isSameYear(a,b){
const da=toDate(a);
const db=toDate(b);
return isValidRawDate(da)&&isValidRawDate(db)&&da.getFullYear()===db.getFullYear();
}
function isBetween(
date,
start,
end,
inclusivity='[]'
){
const d=toDate(date);
const s=toDate(start);
const e=toDate(end);
if(!isValidRawDate(d)||!isValidRawDate(s)||!isValidRawDate(e))return false;
const t=d.getTime();
const lo=Math.min(s.getTime(),e.getTime());
const hi=Math.max(s.getTime(),e.getTime());
const leftInc=inclusivity[0]!=='(';
const rightInc=inclusivity[1]!==')';
const leftOk=leftInc?t>=lo:t>lo;
const rightOk=rightInc?t<=hi:t<hi;
return leftOk&&rightOk;
}
function isToday(date){
return isSameDay(date,new Date());
}
function isYesterday(date){
const y=new Date();
y.setDate(y.getDate()-1);
return isSameDay(date,y);
}
function isTomorrow(date){
const t=new Date();
t.setDate(t.getDate()+1);
return isSameDay(date,t);
}
function isWeekend(date){
const d=toDate(date);
if(!isValidRawDate(d))return false;
const day=d.getDay();
return day===0||day===6;
}
function isWeekday(date){
const d=toDate(date);
if(!isValidRawDate(d))return false;
const day=d.getDay();
return day>=1&&day<=5;
}
function isLeapYear(input){
if(typeof input==='number'&&Number.isInteger(input)&&Math.abs(input)<=99999){
return _isLeapYearNum(input);
}
const d=assertValidDate(input);
return _isLeapYearNum(d.getFullYear());
}
function daysInMonth(input,month){
if(typeof input==='number'&&typeof month==='number'){
return daysInMonthNumber(Math.trunc(input),Math.trunc(month));
}
const d=assertValidDate(input);
return daysInMonthNumber(d.getFullYear(),d.getMonth()+1);
}
function dayOfYear(date){
const d=assertValidDate(date);
const start=Date.UTC(d.getFullYear(),0,0);
const curr=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
return Math.round((curr-start)/MS_DAY);
}
function weekOfYear(date){
const d=assertValidDate(date);
const utc=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
if(d.getFullYear()>=0&&d.getFullYear()<100)utc.setUTCFullYear(d.getFullYear());
const dayNum=utc.getUTCDay()||7;
utc.setUTCDate(utc.getUTCDate()+4-dayNum);
const yearStart=new Date(Date.UTC(utc.getUTCFullYear(),0,1));
if(utc.getUTCFullYear()>=0&&utc.getUTCFullYear()<100)yearStart.setUTCFullYear(utc.getUTCFullYear());
return Math.ceil(((utc.getTime()-yearStart.getTime())/MS_DAY+1)/7);
}
function quarterOfYear(date){
const d=assertValidDate(date);
return Math.floor(d.getMonth()/3)+1;
}
function minDate(...dates){
if(dates.length===0)throw new RangeError('minDate requires at least one date');
let best=assertValidDate(dates[0]);
for(let i=1;i<dates.length;i++){
const candidate=assertValidDate(dates[i]);
if(candidate.getTime()<best.getTime())best=candidate;
}
return best;
}
function maxDate(...dates){
if(dates.length===0)throw new RangeError('maxDate requires at least one date');
let best=assertValidDate(dates[0]);
for(let i=1;i<dates.length;i++){
const candidate=assertValidDate(dates[i]);
if(candidate.getTime()>best.getTime())best=candidate;
}
return best;
}
function isSameOrBefore(a,b,unit){
const[ta,tb]=_compareTime(a,b,unit);
return!Number.isNaN(ta)&&ta<=tb;
}
function isSameOrAfter(a,b,unit){
const[ta,tb]=_compareTime(a,b,unit);
return!Number.isNaN(ta)&&ta>=tb;
}
function compareDates(a,b){
const ta=assertValidDate(a,'a').getTime();
const tb=assertValidDate(b,'b').getTime();
return ta<tb?-1:ta>tb?1:0;
}
function sortDates(dates,order='asc'){
const parsed=dates.map((d)=>assertValidDate(d));
const dir=order==='desc'?-1:1;
return parsed.sort((a,b)=>(a.getTime()-b.getTime())*dir);
}
function closestDate(target,dates){
if(!Array.isArray(dates)||dates.length===0)return null;
const targetMs=assertValidDate(target,'target').getTime();
let best=assertValidDate(dates[0]);
let bestDist=Math.abs(best.getTime()-targetMs);
for(let i=1;i<dates.length;i++){
const cur=assertValidDate(dates[i]);
const dist=Math.abs(cur.getTime()-targetMs);
if(dist<bestDist){
best=cur;
bestDist=dist;
}
}
return best;
}
function isPast(date,nowDate=new Date()){
return isBefore(date,nowDate);
}
function isFuture(date,nowDate=new Date()){
return isAfter(date,nowDate);
}
function isThisWeek(date){
return isSame(date,new Date(),'week');
}
function isThisMonth(date){
return isSameMonth(date,new Date());
}
function isThisYear(date){
return isSameYear(date,new Date());
}
function daysInYear(input){
return isLeapYear(input)?366:365;
}
function isFirstDayOfMonth(date){
const d=toDate(date);
return isValidRawDate(d)&&d.getDate()===1;
}
function isLastDayOfMonth(date){
const d=toDate(date);
return isValidRawDate(d)&&d.getDate()===daysInMonthNumber(d.getFullYear(),d.getMonth()+1);
}
function isSameWeek(a,b,weekStartsOn=0){
const da=toDate(a);
const db=toDate(b);
if(!isValidRawDate(da)||!isValidRawDate(db))return false;
return startOf(da,'week',weekStartsOn).getTime()===startOf(db,'week',weekStartsOn).getTime();
}
function isSameQuarter(a,b){
const da=toDate(a);
const db=toDate(b);
return(
isValidRawDate(da)&&
isValidRawDate(db)&&
da.getFullYear()===db.getFullYear()&&
Math.floor(da.getMonth()/3)===Math.floor(db.getMonth()/3)
);
}
function _calendarMonthDiff(a,b){
const months=(a.getFullYear()-b.getFullYear())*12+(a.getMonth()-b.getMonth());
const anchor=addMonths(b,months);
if(a.getTime()-anchor.getTime()<0){
const prev=addMonths(b,months-1);
return months-(anchor.getTime()-a.getTime())/(anchor.getTime()-prev.getTime());
}
const next=addMonths(b,months+1);
return months+(a.getTime()-anchor.getTime())/(next.getTime()-anchor.getTime());
}
function _countWeekdaysFromMondayEpoch(utcDayIndex){
const shifted=utcDayIndex+3;
const weeks=Math.floor(shifted/7);
const rem=((shifted%7)+7)%7;
return weeks*5+Math.min(rem,5);
}
function _toYmdKey(d){
return`${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function _buildBizMatcher(options)
{
const weekendSet=new Set(
options?.weekendDays&&options.weekendDays.length>0?options.weekendDays:[0,6]
);
const holidaySet=new Set();
if(options?.holidays){
for(let i=0;i<options.holidays.length;i++){
holidaySet.add(_toYmdKey(assertValidDate(options.holidays[i],'holiday')));
}
}
return{weekendSet,holidaySet};
}
function isBusinessDay(date,options){
const d=assertValidDate(date);
if(!options||(!options.holidays?.length&&!options.weekendDays?.length)){
const dow=d.getDay();
return dow!==0&&dow!==6;
}
const{weekendSet,holidaySet}=_buildBizMatcher(options);
return!weekendSet.has(d.getDay())&&!holidaySet.has(_toYmdKey(d));
}
function isHoliday(date,holidays){
const targetKey=_toYmdKey(assertValidDate(date));
for(let i=0;i<holidays.length;i++){
if(_toYmdKey(assertValidDate(holidays[i],'holiday'))===targetKey){
return true;
}
}
return false;
}
function _stepBusinessDay(date,step,options){
const{weekendSet,holidaySet}=_buildBizMatcher(options);
let cur=addDays(assertValidDate(date),step);
for(let guard=0;guard<3660;guard++){
if(!weekendSet.has(cur.getDay())&&!holidaySet.has(_toYmdKey(cur))){
return cur;
}
cur=addDays(cur,step);
}
throw new RangeError('Unable to find a business day within 10 years.');
}
function nextBusinessDay(date,options){
return _stepBusinessDay(date,1,options);
}
function prevBusinessDay(date,options){
return _stepBusinessDay(date,-1,options);
}
function diffMs(a,b){
return assertValidDate(a).getTime()-assertValidDate(b).getTime();
}
function diffIn(a,b,unit,precise=false){
const da=assertValidDate(a);
const db=assertValidDate(b);
const delta=da.getTime()-db.getTime();
const canonical=normalizeUnit(unit);
let raw;
switch(canonical){
case'ms':
raw=delta;
break;
case'second':
raw=delta/MS_SECOND;
break;
case'minute':
raw=delta/MS_MINUTE;
break;
case'hour':
raw=delta/MS_HOUR;
break;
case'day':
raw=delta/MS_DAY;
break;
case'week':
case'isoWeek':
raw=delta/MS_WEEK;
break;
case'month':
raw=_calendarMonthDiff(da,db);
break;
case'quarter':
raw=_calendarMonthDiff(da,db)/3;
break;
case'year':
raw=_calendarMonthDiff(da,db)/12;
break;
}
if(precise)return raw;
const truncated=Math.trunc(raw);
return truncated===0?0:truncated;
}
function age(birthDate,refDate=new Date()){
const birth=assertValidDate(birthDate,'birthDate');
const ref=assertValidDate(refDate,'refDate');
if(birth.getTime()>=ref.getTime()){
return{years:0,months:0,days:0};
}
let years=ref.getFullYear()-birth.getFullYear();
let months=ref.getMonth()-birth.getMonth();
let days=ref.getDate()-birth.getDate();
if(days<0){
months-=1;
const prevMonthYear=ref.getMonth()===0?ref.getFullYear()-1:ref.getFullYear();
const prevMonth1To12=ref.getMonth()===0?12:ref.getMonth();
days+=daysInMonthNumber(prevMonthYear,prevMonth1To12);
}
if(months<0){
years-=1;
months+=12;
}
return{years,months,days};
}
function diffBusinessDays(
start,
end,
options
){
const s=assertValidDate(start,'start');
const e=assertValidDate(end,'end');
if(!options||(!options.holidays?.length&&!options.weekendDays?.length)){
const sIdx=Math.floor(Date.UTC(s.getFullYear(),s.getMonth(),s.getDate())/MS_DAY);
const eIdx=Math.floor(Date.UTC(e.getFullYear(),e.getMonth(),e.getDate())/MS_DAY);
return _countWeekdaysFromMondayEpoch(eIdx)-_countWeekdaysFromMondayEpoch(sIdx);
}
const{weekendSet,holidaySet}=_buildBizMatcher(options);
const sMid=buildLocalDate(s.getFullYear(),s.getMonth(),s.getDate());
const eMid=buildLocalDate(e.getFullYear(),e.getMonth(),e.getDate());
if(sMid.getTime()===eMid.getTime())return 0;
const dir=eMid.getTime()>sMid.getTime()?1:-1;
const from=dir>0?sMid:eMid;
const to=dir>0?eMid:sMid;
let count=0;
const cursor=new Date(from.getTime());
while(cursor.getTime()<to.getTime()){
if(!weekendSet.has(cursor.getDay())&&!holidaySet.has(_toYmdKey(cursor))){
count++;
}
cursor.setDate(cursor.getDate()+1);
}
return dir*count;
}
function addBusinessDays(
date,
days,
options
){
const d=assertValidDate(date);
let remaining=Math.trunc(days);
if(remaining===0)return d;
const dir=remaining>0?1:-1;
if(!options||(!options.holidays?.length&&!options.weekendDays?.length)){
const dow=d.getDay();
if(dow===0||dow===6){
const shift=dir>0?(dow===6?2:1):(dow===6?-1:-2);
d.setDate(d.getDate()+shift);
remaining-=dir;
}
if(remaining!==0){
const fullWeeks=Math.trunc(remaining/5);
if(fullWeeks!==0){
d.setDate(d.getDate()+fullWeeks*7);
remaining-=fullWeeks*5;
}
while(remaining!==0){
d.setDate(d.getDate()+dir);
const day=d.getDay();
if(day!==0&&day!==6){
remaining-=dir;
}
}
}
return d;
}
const{weekendSet,holidaySet}=_buildBizMatcher(options);
if(weekendSet.size>=7)throw new RangeError('weekendDays cannot exclude all 7 days');
while(remaining!==0){
d.setDate(d.getDate()+dir);
if(!weekendSet.has(d.getDay())&&!holidaySet.has(_toYmdKey(d))){
remaining-=dir;
}
}
return d;
}
function nextWeekday(date,weekday){
const d=assertValidDate(date);
const target=((Math.trunc(weekday)%7)+7)%7;
const delta=((target-d.getDay()+7)%7)||7;
d.setDate(d.getDate()+delta);
return d;
}
function eachDayOfInterval(start,end){
const s=assertValidDate(start,'start');
const e=assertValidDate(end,'end');
const startDay=buildLocalDate(s.getFullYear(),s.getMonth(),s.getDate());
const endDay=buildLocalDate(e.getFullYear(),e.getMonth(),e.getDate());
if(startDay.getTime()>endDay.getTime()){
throw new RangeError('Invalid interval: start must not be after end');
}
const out=[];
let cursor=startDay;
while(cursor.getTime()<=endDay.getTime()){
out.push(cursor);
cursor=addDays(cursor,1);
}
return out;
}
function eachMonthOfInterval(start,end){
const s=assertValidDate(start,'start');
const e=assertValidDate(end,'end');
const startMonth=buildLocalDate(s.getFullYear(),s.getMonth(),1);
const endMonth=buildLocalDate(e.getFullYear(),e.getMonth(),1);
if(startMonth.getTime()>endMonth.getTime()){
throw new RangeError('Invalid interval: start must not be after end');
}
const out=[];
let cursor=startMonth;
while(cursor.getTime()<=endMonth.getTime()){
out.push(cursor);
cursor=buildLocalDate(cursor.getFullYear(),cursor.getMonth()+1,1);
}
return out;
}
function intervalsOverlap(a,b,inclusive=false){
const aStart=assertValidDate(a.start,'a.start').getTime();
const aEnd=assertValidDate(a.end,'a.end').getTime();
const bStart=assertValidDate(b.start,'b.start').getTime();
const bEnd=assertValidDate(b.end,'b.end').getTime();
const aLo=Math.min(aStart,aEnd);
const aHi=Math.max(aStart,aEnd);
const bLo=Math.min(bStart,bEnd);
const bHi=Math.max(bStart,bEnd);
return inclusive?aLo<=bHi&&bLo<=aHi:aLo<bHi&&bLo<aHi;
}
function mergeIntervals(intervals){
if(!Array.isArray(intervals)||intervals.length===0)return[];
const normalized=[];
for(let i=0;i<intervals.length;i++){
const item=intervals[i];
const s=assertValidDate(item.start,'interval.start').getTime();
const e=assertValidDate(item.end,'interval.end').getTime();
normalized.push(s<=e?[s,e]:[e,s]);
}
normalized.sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
const merged=[
{start:new Date(normalized[0][0]),end:new Date(normalized[0][1])},
];
for(let i=1;i<normalized.length;i++){
const[curStart,curEnd]=normalized[i];
const prev=merged[merged.length-1];
if(curStart<=prev.end.getTime()){
if(curEnd>prev.end.getTime()){
prev.end=new Date(curEnd);
}
}else{
merged.push({start:new Date(curStart),end:new Date(curEnd)});
}
}
return merged;
}
function clampInterval(interval,bounds){
const iLo=Math.min(assertValidDate(interval.start).getTime(),assertValidDate(interval.end).getTime());
const iHi=Math.max(assertValidDate(interval.start).getTime(),assertValidDate(interval.end).getTime());
const bLo=Math.min(assertValidDate(bounds.start).getTime(),assertValidDate(bounds.end).getTime());
const bHi=Math.max(assertValidDate(bounds.start).getTime(),assertValidDate(bounds.end).getTime());
const clampedStart=Math.max(bLo,Math.min(bHi,iLo));
const clampedEnd=Math.max(clampedStart,Math.min(bHi,iHi));
return{start:new Date(clampedStart),end:new Date(clampedEnd)};
}
function getMonthGrid(
year,
month1To12,
weekStartsOn=0
){
const y=Math.trunc(year);
const m=Math.trunc(month1To12);
if(m<1||m>12)throw new RangeError(`Invalid month (1-12): ${month1To12}`);
const first=buildLocalDate(y,m-1,1);
const offset=(first.getDay()-weekStartsOn+7)%7;
const cursor=buildLocalDate(y,m-1,1-offset);
const nowDate=new Date();
const todayKey=_toYmdKey(nowDate);
const cells=[];
for(let i=0;i<42;i++){
const cellDate=new Date(cursor.getTime());
const dow=cellDate.getDay();
cells.push({
date:cellDate,
year:cellDate.getFullYear(),
month:cellDate.getMonth()+1,
day:cellDate.getDate(),
isCurrentMonth:cellDate.getFullYear()===y&&cellDate.getMonth()+1===m,
isWeekend:dow===0||dow===6,
isToday:_toYmdKey(cellDate)===todayKey,
});
cursor.setDate(cursor.getDate()+1);
}
return cells;
}
function diffYears(a,b,precise=false){
return diffIn(a,b,'year',precise);
}
function diffMonths(a,b,precise=false){
return diffIn(a,b,'month',precise);
}
function diffWeeks(a,b,precise=false){
return diffIn(a,b,'week',precise);
}
function diffDays(a,b,precise=false){
return diffIn(a,b,'day',precise);
}
function diffHours(a,b,precise=false){
return diffIn(a,b,'hour',precise);
}
function diffMinutes(a,b,precise=false){
return diffIn(a,b,'minute',precise);
}
function diffSeconds(a,b,precise=false){
return diffIn(a,b,'second',precise);
}
function elapsedMs(start,end=new Date()){
return Math.max(0,diffMs(end,start));
}
function eachWeekOfInterval(
start,
end,
weekStartsOn=0
){
const s=startOf(assertValidDate(start,'start'),'week',weekStartsOn);
const e=startOf(assertValidDate(end,'end'),'week',weekStartsOn);
if(s.getTime()>e.getTime()){
throw new RangeError('Invalid interval: start must not be after end');
}
const out=[];
let cursor=s;
while(cursor.getTime()<=e.getTime()){
out.push(cursor);
cursor=addDays(cursor,7);
}
return out;
}
function eachHourOfInterval(start,end){
const s=startOf(assertValidDate(start,'start'),'hour');
const e=startOf(assertValidDate(end,'end'),'hour');
if(s.getTime()>e.getTime()){
throw new RangeError('Invalid interval: start must not be after end');
}
const out=[];
let t=s.getTime();
const endMs=e.getTime();
while(t<=endMs){
out.push(new Date(t));
t+=MS_HOUR;
}
return out;
}
function getWeekdaysInMonth(
year,
month1To12,
options
){
const y=Math.trunc(year);
const m=Math.trunc(month1To12);
if(m<1||m>12)throw new RangeError(`Invalid month (1-12): ${month1To12}`);
const total=daysInMonthNumber(y,m);
const out=[];
for(let day=1;day<=total;day++){
const candidate=buildLocalDate(y,m-1,day);
if(isBusinessDay(candidate,options))out.push(candidate);
}
return out;
}
function duration(
input,
unit='ms'
){
let parts={};
if(typeof input==='string'){
const parsed=parseISODuration(input);
const sign=parsed.negative?-1:1;
parts={
years:sign*parsed.years,
months:sign*parsed.months,
weeks:sign*parsed.weeks,
days:sign*parsed.days,
hours:sign*parsed.hours,
minutes:sign*parsed.minutes,
seconds:sign*parsed.seconds,
ms:sign*parsed.ms,
};
}else if(typeof input==='number'){
const canonical=normalizeUnit(unit);
switch(canonical){
case'year':parts={years:input};break;
case'quarter':parts={months:input*3};break;
case'month':parts={months:input};break;
case'week':
case'isoWeek':parts={weeks:input};break;
case'day':parts={days:input};break;
case'hour':parts={hours:input};break;
case'minute':parts={minutes:input};break;
case'second':parts={seconds:input};break;
case'ms':parts={ms:input};break;
}
}else if(input&&typeof input==='object'){
parts={...input};
}
const years=parts.years??0;
const months=parts.months??0;
const weeks=parts.weeks??0;
const days=parts.days??0;
const hours=parts.hours??0;
const minutes=parts.minutes??0;
const seconds=parts.seconds??0;
const ms=parts.ms??parts.milliseconds??0;
const totalMilliseconds=
years*365.2425*MS_DAY+
months*30.436875*MS_DAY+
weeks*MS_WEEK+
days*MS_DAY+
hours*MS_HOUR+
minutes*MS_MINUTE+
seconds*MS_SECOND+
ms;
const asUnit=(target)=>{
switch(normalizeUnit(target)){
case'ms':return totalMilliseconds;
case'second':return totalMilliseconds/MS_SECOND;
case'minute':return totalMilliseconds/MS_MINUTE;
case'hour':return totalMilliseconds/MS_HOUR;
case'day':return totalMilliseconds/MS_DAY;
case'week':
case'isoWeek':return totalMilliseconds/MS_WEEK;
case'month':return totalMilliseconds/(30.436875*MS_DAY);
case'quarter':return totalMilliseconds/(3*30.436875*MS_DAY);
case'year':return totalMilliseconds/(365.2425*MS_DAY);
}
};
return{
years,
months,
weeks,
days,
hours,
minutes,
seconds,
ms,
totalMs:()=>totalMilliseconds,
as:asUnit,
humanize:(opts)=>humanizeDuration(totalMilliseconds,opts),
toISO:()=>toISODuration({years,months,weeks,days,hours,minutes,seconds,ms}),
addTo:(date)=>addTime(date,parts),
subtractFrom:(date)=>subTime(date,parts),
};
}
function _addByUnit(d,amount,unit,tz){
if(tz)return addInZone(d,amount,unit,tz);
switch(normalizeUnit(unit)){
case'year':return addYears(d,amount);
case'quarter':return addMonths(d,amount*3);
case'month':return addMonths(d,amount);
case'week':
case'isoWeek':return addWeeks(d,amount);
case'day':return addDays(d,amount);
case'hour':return addHours(d,amount);
case'minute':return addMinutes(d,amount);
case'second':return addSeconds(d,amount);
case'ms':return addMs(d,amount);
}
}
function _unwrapInput(val){
if(val!==null&&typeof val==='object'&&'value'in val&&val.value instanceof Date){
return val.value;
}
return val;
}
function _getChainWallParts(d,tz)
{
if(!tz){
return{
year:d.getFullYear(),
month:d.getMonth()+1,
day:d.getDate(),
weekday:d.getDay(),
hour:d.getHours(),
minute:d.getMinutes(),
second:d.getSeconds(),
ms:d.getMilliseconds(),
};
}
if(isUtcZoneName(tz)){
return{
year:d.getUTCFullYear(),
month:d.getUTCMonth()+1,
day:d.getUTCDate(),
weekday:d.getUTCDay(),
hour:d.getUTCHours(),
minute:d.getUTCMinutes(),
second:d.getUTCSeconds(),
ms:d.getUTCMilliseconds(),
};
}
const zp=getZoneParts(d,tz);
return{...zp,ms:d.getMilliseconds()};
}
function _makeChain(dateObj,tz,loc){
const d=new Date(dateObj.getTime());
const compareAtUnit=(other,unit)=>{
const o=toDate(_unwrapInput(other));
if(!unit)return[d.getTime(),o.getTime()];
if(tz){
return[startOfInZone(d,unit,tz).getTime(),startOfInZone(o,unit,tz).getTime()];
}
return[startOf(d,unit).getTime(),startOf(o,unit).getTime()];
};
const applyParts=(partsOrUnit,value)=>{
let parts;
if(typeof partsOrUnit==='string'){
const canonical=normalizeUnit(partsOrUnit);
const val=value??0;
parts={};
if(canonical==='year')parts.year=val;
else if(canonical==='month')parts.month=val;
else if(canonical==='day')parts.day=val;
else if(canonical==='hour')parts.hour=val;
else if(canonical==='minute')parts.minute=val;
else if(canonical==='second')parts.second=val;
else if(canonical==='ms')parts.ms=val;
}else{
parts=partsOrUnit;
}
if(!tz)return setParts(d,parts);
const cur=_getChainWallParts(d,tz);
return resolveWallClockToUTC(
parts.year??cur.year,
parts.month??cur.month,
parts.day??cur.day,
parts.hour??cur.hour,
parts.minute??cur.minute,
parts.second??cur.second,
parts.ms??parts.millisecond??cur.ms,
tz,
'compatible'
);
};
const fmtInCurrent=(pattern,overrideLoc)=>{
const effectiveLoc=overrideLoc??loc;
if(!tz)return format(d,pattern,effectiveLoc);
if(isUtcZoneName(tz))return formatUTC(d,pattern,effectiveLoc);
return formatInZone(d,tz,pattern||'YYYY-MM-DD HH:mm:ss Z',effectiveLoc);
};
const api={
get value(){
return new Date(d.getTime());
},
toDate:()=>new Date(d.getTime()),
valueOf:()=>d.getTime(),
toJSON:()=>toISO(d),
toString:()=>(tz?fmtInCurrent():d.toString()),
clone:()=>_makeChain(d,tz,loc),
isValid:()=>isValidRawDate(d),
toISO:()=>toISO(d),
toUnix:()=>toUnix(d),
toUnixMs:()=>toUnixMs(d),
timeZone:()=>tz||getLocalTimezone(),
locale:((newLocale)=>{
if(newLocale===undefined)return loc;
return _makeChain(d,tz,newLocale);
}),
tz:(timeZone,keepLocalTime=false)=>{
if(!keepLocalTime)return _makeChain(d,timeZone,loc);
const cur=_getChainWallParts(d,tz);
const nextDate=resolveWallClockToUTC(
cur.year,
cur.month,
cur.day,
cur.hour,
cur.minute,
cur.second,
cur.ms,
timeZone,
'compatible'
);
return _makeChain(nextDate,timeZone,loc);
},
utc:(keepLocalTime=false)=>api.tz('UTC',keepLocalTime),
local:()=>_makeChain(d,undefined,loc),
offsetMinutes:()=>getOffsetMinutes(d,tz),
offsetString:(compact)=>getOffsetString(d,tz,compact),
year:()=>_getChainWallParts(d,tz).year,
month:()=>_getChainWallParts(d,tz).month,
date:()=>_getChainWallParts(d,tz).day,
day:()=>_getChainWallParts(d,tz).weekday,
hour:()=>_getChainWallParts(d,tz).hour,
minute:()=>_getChainWallParts(d,tz).minute,
second:()=>_getChainWallParts(d,tz).second,
millisecond:()=>_getChainWallParts(d,tz).ms,
get:(unit)=>{
const p=_getChainWallParts(d,tz);
switch(normalizeUnit(unit)){
case'year':return p.year;
case'quarter':return Math.floor((p.month-1)/3)+1;
case'month':return p.month;
case'day':return p.day;
case'hour':return p.hour;
case'minute':return p.minute;
case'second':return p.second;
case'ms':return p.ms;
case'week':
case'isoWeek':return weekOfYear(d);
}
},
format:fmtInCurrent,
formatUTC:(pattern,overrideLoc)=>formatUTC(d,pattern,overrideLoc??loc),
formatInZone:(zone,opts,overrideLoc)=>formatInZone(d,zone,opts,overrideLoc??loc),
formatDate:(zone)=>formatDate(d,zone??tz),
formatTime:(zone)=>formatTime(d,zone??tz),
formatDateTime:(zone)=>formatDateTime(d,zone??tz),
formatShort:(overrideLoc)=>formatShort(d,overrideLoc??loc),
formatLong:(overrideLoc)=>formatLong(d,overrideLoc??loc),
relativeTime:(base,overrideLoc)=>
relativeTime(d,base?_unwrapInput(base):new Date(),overrideLoc??loc),
calendarTime:(ref,overrideLoc,zone)=>
calendarTime(d,ref?_unwrapInput(ref):new Date(),overrideLoc??loc,zone??tz),
fromNow:(overrideLoc)=>fromNow(d,overrideLoc??loc),
toNow:(overrideLoc)=>toNow(d,overrideLoc??loc),
add:(amount,unit)=>_makeChain(_addByUnit(d,amount,unit,tz),tz,loc),
sub:(amount,unit)=>_makeChain(_addByUnit(d,-amount,unit,tz),tz,loc),
subtract:(amount,unit)=>_makeChain(_addByUnit(d,-amount,unit,tz),tz,loc),
addTime:(dur)=>_makeChain(addTime(d,dur),tz,loc),
subTime:(dur)=>_makeChain(subTime(d,dur),tz,loc),
addYears:(n)=>_makeChain(_addByUnit(d,n,'year',tz),tz,loc),
addMonths:(n)=>_makeChain(_addByUnit(d,n,'month',tz),tz,loc),
addWeeks:(n)=>_makeChain(_addByUnit(d,n,'week',tz),tz,loc),
addDays:(n)=>_makeChain(_addByUnit(d,n,'day',tz),tz,loc),
addHours:(n)=>_makeChain(_addByUnit(d,n,'hour',tz),tz,loc),
addMinutes:(n)=>_makeChain(_addByUnit(d,n,'minute',tz),tz,loc),
addSeconds:(n)=>_makeChain(_addByUnit(d,n,'second',tz),tz,loc),
addMs:(n)=>_makeChain(_addByUnit(d,n,'ms',tz),tz,loc),
subYears:(n)=>_makeChain(_addByUnit(d,-n,'year',tz),tz,loc),
subMonths:(n)=>_makeChain(_addByUnit(d,-n,'month',tz),tz,loc),
subWeeks:(n)=>_makeChain(_addByUnit(d,-n,'week',tz),tz,loc),
subDays:(n)=>_makeChain(_addByUnit(d,-n,'day',tz),tz,loc),
subHours:(n)=>_makeChain(_addByUnit(d,-n,'hour',tz),tz,loc),
subMinutes:(n)=>_makeChain(_addByUnit(d,-n,'minute',tz),tz,loc),
subSeconds:(n)=>_makeChain(_addByUnit(d,-n,'second',tz),tz,loc),
subMs:(n)=>_makeChain(_addByUnit(d,-n,'ms',tz),tz,loc),
addInZone:(n,unit,zone)=>_makeChain(addInZone(d,n,unit,zone),tz,loc),
subInZone:(n,unit,zone)=>_makeChain(subInZone(d,n,unit,zone),tz,loc),
addBusinessDays:(n,opts)=>_makeChain(addBusinessDays(d,n,opts),tz,loc),
startOf:(unit,weekStartsOn)=>
_makeChain(tz?startOfInZone(d,unit,tz,weekStartsOn):startOf(d,unit,weekStartsOn),tz,loc),
endOf:(unit,weekStartsOn)=>
_makeChain(tz?endOfInZone(d,unit,tz,weekStartsOn):endOf(d,unit,weekStartsOn),tz,loc),
startOfInZone:(unit,zone,weekStartsOn)=>
_makeChain(startOfInZone(d,unit,zone,weekStartsOn),tz,loc),
endOfInZone:(unit,zone,weekStartsOn)=>
_makeChain(endOfInZone(d,unit,zone,weekStartsOn),tz,loc),
set:(partsOrUnit,value)=>_makeChain(applyParts(partsOrUnit,value),tz,loc),
clamp:(min,max)=>_makeChain(clampDate(d,_unwrapInput(min),_unwrapInput(max)),tz,loc),
lowerBound:(min)=>_makeChain(lowerBound(d,_unwrapInput(min)),tz,loc),
upperBound:(max)=>_makeChain(upperBound(d,_unwrapInput(max)),tz,loc),
toUTC:(zone,disambig)=>_makeChain(toUTC(d,zone??tz,disambig),'UTC',loc),
fromUTC:(zone)=>_makeChain(fromUTC(d,zone),undefined,loc),
convertZone:(fromTz,toTz,disambig)=>_makeChain(convertZone(d,fromTz,toTz,disambig),undefined,loc),
isBefore:(other,unit)=>{
const[ta,tb]=compareAtUnit(other,unit);
return ta<tb;
},
isAfter:(other,unit)=>{
const[ta,tb]=compareAtUnit(other,unit);
return ta>tb;
},
isSame:(other,unit)=>{
const[ta,tb]=compareAtUnit(other,unit);
return!Number.isNaN(ta)&&ta===tb;
},
isSameOrBefore:(other,unit)=>{
const[ta,tb]=compareAtUnit(other,unit);
return!Number.isNaN(ta)&&ta<=tb;
},
isSameOrAfter:(other,unit)=>{
const[ta,tb]=compareAtUnit(other,unit);
return!Number.isNaN(ta)&&ta>=tb;
},
isSameDay:(other)=>
tz?isSameInZone(d,_unwrapInput(other),'day',tz):isSameDay(d,_unwrapInput(other)),
isSameWeek:(other,weekStartsOn)=>isSameWeek(d,_unwrapInput(other),weekStartsOn),
isSameMonth:(other)=>
tz?isSameInZone(d,_unwrapInput(other),'month',tz):isSameMonth(d,_unwrapInput(other)),
isSameQuarter:(other)=>isSameQuarter(d,_unwrapInput(other)),
isSameYear:(other)=>
tz?isSameInZone(d,_unwrapInput(other),'year',tz):isSameYear(d,_unwrapInput(other)),
isSameInZone:(other,unit,zone)=>isSameInZone(d,_unwrapInput(other),unit,zone),
isBetween:(start,end,inc)=>isBetween(d,_unwrapInput(start),_unwrapInput(end),inc),
isDST:(zone)=>isDST(d,zone??tz),
isToday:()=>isToday(d),
isYesterday:()=>isYesterday(d),
isTomorrow:()=>isTomorrow(d),
isWeekend:()=>isWeekend(d),
isWeekday:()=>isWeekday(d),
isFirstDayOfMonth:()=>isFirstDayOfMonth(d),
isLastDayOfMonth:()=>isLastDayOfMonth(d),
isLeapYear:()=>isLeapYear(d),
daysInMonth:()=>daysInMonth(d),
dayOfYear:()=>dayOfYear(d),
weekOfYear:()=>weekOfYear(d),
quarterOfYear:()=>quarterOfYear(d),
diff:(other,unit='ms',precise=false)=>diffIn(d,_unwrapInput(other),unit,precise),
diffDays:(other,precise=false)=>diffDays(d,_unwrapInput(other),precise),
diffBusinessDays:(other,opts)=>diffBusinessDays(d,_unwrapInput(other),opts),
isHoliday:(holidays)=>isHoliday(d,holidays),
nextBusinessDay:(opts)=>_makeChain(nextBusinessDay(d,opts),tz,loc),
prevBusinessDay:(opts)=>_makeChain(prevBusinessDay(d,opts),tz,loc),
toTemporalInstant:()=>toTemporalInstant(d),
age:(ref)=>age(d,ref?_unwrapInput(ref):new Date()),
};
return api;
}
function _createChain(
input=new Date(),
patternOrOptions,
locale
){
if(typeof patternOrOptions==='string'&&typeof input==='string'){
const parsed=parseFormat(input,patternOrOptions,undefined,'compatible',locale);
return _makeChain(parsed,undefined,locale);
}
if(patternOrOptions&&typeof patternOrOptions==='object'){
const opts=patternOrOptions;
const base=
opts.format&&typeof input==='string'
?parseFormat(input,opts.format,opts.timeZone,opts.disambiguation??'compatible',opts.locale??locale)
:toDate(_unwrapInput(input));
return _makeChain(base,opts.timeZone,opts.locale??locale);
}
return _makeChain(toDate(_unwrapInput(input)),undefined,locale);
}
function _attachChainStatics(fn){
fn.tz=(wallOrInput,timeZone,disambiguation='compatible')=>{
if(typeof wallOrInput==='string'&&!/[Zz]$|[+-]\d{2}:?\d{2}$/.test(wallOrInput.trim())){
return _makeChain(parseInZone(wallOrInput,timeZone,disambiguation),timeZone);
}
return _makeChain(toDate(_unwrapInput(wallOrInput)),timeZone);
};
fn.utc=(input=new Date(),pattern)=>{
if(pattern&&typeof input==='string'){
return _makeChain(parseFormat(input,pattern,'UTC'),'UTC');
}
return _makeChain(toDate(_unwrapInput(input)),'UTC');
};
fn.unix=(seconds)=>_makeChain(fromUnix(seconds));
fn.fromFormat=(input,pattern,timeZone,locale)=>
_makeChain(parseFormat(input,pattern,timeZone,'compatible',locale),timeZone,locale);
return fn;
}
function chain(
input=new Date(),
patternOrOptions,
locale
){
return _createChain(input,patternOrOptions,locale);
}
_attachChainStatics(chain);
function dk(
input=new Date(),
patternOrOptions,
locale
){
return _createChain(input,patternOrOptions,locale);
}
_attachChainStatics(dk);
const VERSION='1.3.0';
const fdk={VERSION,now,utcNow,parseDate,fromUnix,fromUnixMs,toUnix,toUnixMs,fromISO,toISO,parseFormat,parseISODuration,toISODuration,cloneDate,isValidDate,today,tomorrow,yesterday,toTemporalInstant,toUTC,fromUTC,convertZone,parseInZone,getOffsetMinutes,getOffsetString,getLocalTimezone,isDST,getDSTTransitions,addInZone,subInZone,startOfInZone,endOfInZone,isSameInZone,startOfDayUTC,endOfDayUTC,getTimezones,getCountryTimezones,getTimezoneCountry,getTimezoneInfo,listTimezones,listCountries,getMeetingOverlap,format,formatUTC,formatInZone,formatIntl,relativeTime,humanizeDuration,countdown,liveRelativeTime,liveClock,formatDate,formatTime,formatDateTime,formatShort,formatLong,liveTimezoneList,formatRange,calendarTime,fromNow,toNow,formatDuration,addYears,addMonths,addWeeks,addDays,addHours,addMinutes,addSeconds,addMs,subTime,startOf,endOf,setParts,clampDate,subYears,subMonths,subWeeks,subDays,subHours,subMinutes,subSeconds,subMs,addTime,lowerBound,upperBound,startOfToday,endOfToday,startOfWeek,endOfWeek,startOfMonth,endOfMonth,startOfYear,endOfYear,isBefore,isAfter,isSame,isSameDay,isSameMonth,isSameYear,isBetween,isToday,isYesterday,isTomorrow,isWeekend,isWeekday,isLeapYear,daysInMonth,dayOfYear,weekOfYear,quarterOfYear,minDate,maxDate,isSameOrBefore,isSameOrAfter,compareDates,sortDates,closestDate,isPast,isFuture,isThisWeek,isThisMonth,isThisYear,daysInYear,isFirstDayOfMonth,isLastDayOfMonth,isSameWeek,isSameQuarter,isBusinessDay,isHoliday,nextBusinessDay,prevBusinessDay,diffMs,diffIn,age,diffBusinessDays,addBusinessDays,nextWeekday,eachDayOfInterval,eachMonthOfInterval,intervalsOverlap,mergeIntervals,clampInterval,getMonthGrid,diffYears,diffMonths,diffWeeks,diffDays,diffHours,diffMinutes,diffSeconds,elapsedMs,eachWeekOfInterval,eachHourOfInterval,getWeekdaysInMonth,duration,chain,dk};
export { VERSION, now, utcNow, parseDate, fromUnix, fromUnixMs, toUnix, toUnixMs, fromISO, toISO, parseFormat, parseISODuration, toISODuration, cloneDate, isValidDate, today, tomorrow, yesterday, toTemporalInstant, toUTC, fromUTC, convertZone, parseInZone, getOffsetMinutes, getOffsetString, getLocalTimezone, isDST, getDSTTransitions, addInZone, subInZone, startOfInZone, endOfInZone, isSameInZone, startOfDayUTC, endOfDayUTC, getTimezones, getCountryTimezones, getTimezoneCountry, getTimezoneInfo, listTimezones, listCountries, getMeetingOverlap, format, formatUTC, formatInZone, formatIntl, relativeTime, humanizeDuration, countdown, liveRelativeTime, liveClock, formatDate, formatTime, formatDateTime, formatShort, formatLong, liveTimezoneList, formatRange, calendarTime, fromNow, toNow, formatDuration, addYears, addMonths, addWeeks, addDays, addHours, addMinutes, addSeconds, addMs, subTime, startOf, endOf, setParts, clampDate, subYears, subMonths, subWeeks, subDays, subHours, subMinutes, subSeconds, subMs, addTime, lowerBound, upperBound, startOfToday, endOfToday, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, isBefore, isAfter, isSame, isSameDay, isSameMonth, isSameYear, isBetween, isToday, isYesterday, isTomorrow, isWeekend, isWeekday, isLeapYear, daysInMonth, dayOfYear, weekOfYear, quarterOfYear, minDate, maxDate, isSameOrBefore, isSameOrAfter, compareDates, sortDates, closestDate, isPast, isFuture, isThisWeek, isThisMonth, isThisYear, daysInYear, isFirstDayOfMonth, isLastDayOfMonth, isSameWeek, isSameQuarter, isBusinessDay, isHoliday, nextBusinessDay, prevBusinessDay, diffMs, diffIn, age, diffBusinessDays, addBusinessDays, nextWeekday, eachDayOfInterval, eachMonthOfInterval, intervalsOverlap, mergeIntervals, clampInterval, getMonthGrid, diffYears, diffMonths, diffWeeks, diffDays, diffHours, diffMinutes, diffSeconds, elapsedMs, eachWeekOfInterval, eachHourOfInterval, getWeekdaysInMonth, duration, chain, dk };
export default fdk;

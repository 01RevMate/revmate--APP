/** RFC 5545 text fields must never introduce an untrusted content line. */
export function escapeCalendarText(value: string): string {
  return value.replace(/\r\n|\r/g,"\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g," ").replace(/([\\,;])/g,"\\$1").replace(/\n/g,"\\n");
}
export function calendarLines(lines: readonly string[]): string {
  const encoder=new TextEncoder();
  return lines.map(line=>{
    if(/[\r\n]/.test(line))throw new Error("Calendar line contains an unescaped break");
    let result="",current="",bytes=0;
    for(const char of line){
      const len=encoder.encode(char).length;
      if(bytes+len>75){result+=current+"\r\n";current=" ";bytes=1;}
      current+=char;bytes+=len;
    }
    return result+current;
  }).join("\r\n")+"\r\n";
}
/** Date-only calendar values use calendar days, never the device's UTC offset. */
export function allDayDates(isoDate: string): {day:string;end:string}|null {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(isoDate))return null;
  const d=new Date(isoDate+"T00:00:00Z");
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==isoDate)return null;
  d.setUTCDate(d.getUTCDate()+1);
  const end=d.toISOString().slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(end))return null;
  return {day:isoDate.replace(/-/g,""),end:end.replace(/-/g,"")};
}

// Keep this standalone Apps Script private. Run connectSeatSphere once.
const endpoint = 'SERVICE_URL';
const deliveryKey = 'PRIVATE_TOKEN';
function connectSeatSphere() {
  sendTickets();
  stopSending();
  ScriptApp.newTrigger('sendTickets').timeBased().everyMinutes(5).create();
}
function stopSending() {
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='sendTickets').forEach(t=>ScriptApp.deleteTrigger(t));
}
function callSeatSphere(body) {
  const r = UrlFetchApp.fetch(endpoint, {
    method:'post', contentType:'application/json', payload:JSON.stringify(body),
    headers:{'X-Delivery-Key':deliveryKey}, followRedirects:false, muteHttpExceptions:true
  });
  if (r.getResponseCode() === 403) stopSending();
  if (r.getResponseCode() !== 200) throw Error('Sender connection error '+r.getResponseCode());
  return JSON.parse(r.getContentText());
}
function sendTickets() {
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(1000))return;
  try {
    const props=PropertiesService.getScriptProperties();
    for(let i=0;i<10;i++){
      const job=callSeatSphere({action:'pull',quota:MailApp.getRemainingDailyQuota()});
      if(job.idle) break;
      if(!props.getProperty(job.id)){
        const file=Utilities.newBlob(Utilities.base64Decode(job.pdf),'application/pdf','SeatSphere-'+job.reference+'.pdf');
        MailApp.sendEmail({to:job.to,subject:'SeatSphere | Reservation '+job.reference,name:'SeatSphere',
          body:'Your SeatSphere reservation is attached. Each seat has its own QR code. Keep this file private.\n\nNo payment was taken. This reservation is not valid for venue entry.',
          attachments:[file]});
        props.setProperty(job.id,'sent');
      }
      callSeatSphere({action:'ack',id:job.id,receipt:job.receipt});
      props.deleteProperty(job.id);
    }
  } finally {lock.releaseLock()}
}


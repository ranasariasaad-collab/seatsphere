// Keep this standalone Apps Script private. Run connectSeatzo once.
const endpoint = 'SERVICE_URL';
const deliveryKey = 'PRIVATE_TOKEN';
function connectSeatzo() {
  sendTickets();
  stopSending();
  ScriptApp.newTrigger('sendTickets').timeBased().everyMinutes(5).create();
}
function stopSending() {
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='sendTickets').forEach(t=>ScriptApp.deleteTrigger(t));
}
function callSeatzo(body) {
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
      const job=callSeatzo({action:'pull',quota:MailApp.getRemainingDailyQuota()});
      if(job.idle) break;
      if(!props.getProperty(job.id)){
        const file=Utilities.newBlob(Utilities.base64Decode(job.pdf),'application/pdf','Seatzo-'+job.reference+'.pdf');
        MailApp.sendEmail({to:job.to,subject:'Seatzo | Reservation '+job.reference,name:'Seatzo',
          body:'Your Seatzo reservation is attached. Each seat has its own QR code. Keep this file private.\n\nNo payment was taken. This reservation is not valid for venue entry.',
          attachments:[file]});
        props.setProperty(job.id,'sent');
      }
      callSeatzo({action:'ack',id:job.id,receipt:job.receipt});
      props.deleteProperty(job.id);
    }
  } finally {lock.releaseLock()}
}


// just run one time by the mail id who want to share to config.TARGET_EMAILS after running Code.gs script
function shareRunOnce() {
  var config = getConfig();
  var myDrive = DriveApp.getRootFolder();
  var sharedFolder = myDrive.getFoldersByName(config.SHARED_FOLDER).next();
  var editors = new Set(
    sharedFolder.getEditors().map((email) => email.getEmail())
  );
  var pendingToShare = config.TARGET_EMAILS.filter(
    (email) => !editors.has(email)
  );

  if (pendingToShare.length > 0) {
    shareToTargetMails(pendingToShare, editors, sharedFolder);
  }
}

function shareToTargetMails(targetMails, existingEditors, sharedFolder) {
  targetMails.forEach(function (email) {
    try {
      if (!existingEditors.has(email)) {
        sharedFolder.addEditor(email);
        console.log("Shared folder with: " + email);
      } else {
        console.log("Already shared with: " + email);
      }
    } catch (e) {
      Logger.log("Error sharing with " + email + ": " + e);
    }
  });
}

function deleteItemsFromMasterMail() {

  var config = getConfig();
  var myDrive = DriveApp.getRootFolder();
  var masterFolder = myDrive.getFoldersByName("Master_Folder").next()

  var shortcuts = masterFolder.getFiles()

  while (shortcuts.hasNext()) {
    var shortcut = shortcuts.next()
    var folder = DriveApp.getFolderById(shortcut.getTargetId())
    var deleteFolder = folder.getFoldersByName(config.DELETE_FOLDER).next()
    var newOwnerEmail = folder.getName() + '@gmail.com'
    if (newOwnerEmail != 'aa.share.market@gmail.com') continue;
    console.log(newOwnerEmail)
    var OtherOwnerItems = listOtherOwnerItems(folder, config)
    console.log(OtherOwnerItems)
    return
    trashItems(folder, config.SCRIPT_RUNNER_EMAIL, deleteFolder)

    OtherOwnerItems.folderList.forEach(innerFolder => {
      transferFolderOwnership(innerFolder.getId(), newOwnerEmail)
    })

    OtherOwnerItems.fileList.forEach(file => {
      transferFileOwnership(file.getId(), newOwnerEmail)
    })
  }
}

function transferFolderOwnership(folderId, newOwnerEmail) {
  try {
    DriveApp.getFolderById(folderId).addEditor(newOwnerEmail);
    console.log('Granted editor permissions to ' + newOwnerEmail);

    var resource = {
      'role': 'writer',
      'type': 'user',
      'emailAddress': newOwnerEmail,
      'value': newOwnerEmail,
      'pendingOwner': true
    };

    Drive.Permissions.insert(resource, folderId, {
      'sendNotificationEmails': false
    });

    console.log('Ownership transfer request sent successfully for folder ID: ' + folderId);
    console.log(newOwnerEmail + ' must now accept the request either via their email link or their own script.');
  } catch (e) {
    console.log('Error initiating transfer: ' + e.message);
  }
}

function transferFileOwnership(fileId, newOwnerEmail) {
  try {
    DriveApp.getFileById(fileId).addEditor(newOwnerEmail);
    console.log('Granted editor permissions to ' + newOwnerEmail);

    var resource = {
      'role': 'writer',
      'type': 'user',
      'emailAddress': newOwnerEmail,
      'value': newOwnerEmail,
      'pendingOwner': true
    };

    Drive.Permissions.insert(resource, fileId, {
      'sendNotificationEmails': false
    });

    console.log('Ownership transfer request sent successfully for file ID: ' + fileId);
    console.log(newOwnerEmail + ' must now accept the request either via their email link or their own script.');
  } catch (e) {
    console.log('Error initiating transfer: ' + e.message);
  }
}

function listOtherOwnerItems(folder, config) {

  var folderList = []
  var fileList = []
  
  config.MASTER_EMAILS.forEach(email => {
    console.log("folder: " + folder.getName())
    console.log(`'${email}' in owners and mimeType = 'application/vnd.google-apps.folder'`)
    var folders = folder.searchFolders(
      `'${email}' in owners`
    );

    while (folders.hasNext()) {
      folderList.push(folders.next())
    }
    console.log(`'${email}' in owners and mimeType != 'application/vnd.google-apps.folder'`)
    var files = folder.searchFiles(
      `'${email}' in owners`
    );

    while (files.hasNext()) {
      fileList.push(files.next())
    }
  })

  return { "folderList": folderList, "fileList": fileList }
}

function getAllItems(folder) {

  var folders = folder.getFolders();
  var files = folder.getFiles();
  var folderList = []
  var fileList = []
  var config = getConfig()

  while (folders.hasNext()) {
    var folder = folders.next()
    if (config.MASTER_EMAILS.includes(folder.getOwner().getEmail())) {

      folderList.push(folder.getName())
      folderList = folderList.concat(getAllItems(folder).folderList)
      fileList = fileList.concat(getAllItems(folder).fileList)
    }
  }

  while (files.hasNext()) {
    if (config.MASTER_EMAILS.includes(folder.getOwner().getEmail())) {
      fileList.push(files.next().getName())
    }
  }

  return { "folderList": folderList, "fileList": fileList }
}

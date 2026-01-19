function setupShareSystem() {

    var config = getConfig();
    var myDrive = DriveApp.getRootFolder();
    var sharedFolder = myDrive.getFoldersByName(config.SHARED_FOLDER)

    if (!sharedFolder.hasNext()) {
        sharedFolder = createNewFolder(config.SHARED_FOLDER, myDrive)
    } else {
        sharedFolder = sharedFolder.next()
    }

    var deleteFolder = sharedFolder.getFoldersByName(config.DELETE_FOLDER)
    if (!deleteFolder.hasNext()) {
        deleteFolder = createNewFolder(config.DELETE_FOLDER, myDrive)
    } else {
        deleteFolder = deleteFolder.next()
    }

    var Items = getNewItemsFromFolder(myDrive, sharedFolder);

    if (Items.folderList.length > 0) {
        Items.folderList.forEach(folder => {
            moveItem(folder, sharedFolder)
        })
    }

    if (Items.fileList.length > 0) {
        Items.fileList.forEach(file => {
            moveItem(file, sharedFolder)
        })
    }

    trashItems(sharedFolder, config.SCRIPT_RUNNER_EMAIL, deleteFolder)

    runAcceptOwnership(config)
}

function trashItems(folder, scriptRunnerEmail, deleteFolder) {

    var trashFolder = folder.getFoldersByName(deleteFolder.getName()).next()
    var scriptRunnerEmail = Session.getActiveUser().getEmail()

    var Items = getNewItemsFromFolder(trashFolder);

    if (Items.folderList.length > 0) {
        Items.folderList.forEach(folder => {
            if (scriptRunnerEmail === folder.getOwner().getEmail()) {
                folder.setTrashed(true);
            }
            console.log("Folder: " + folder.getName() + " moved to trash.");
        })
    }

    if (Items.fileList.length > 0) {
        Items.fileList.forEach(file => {
            if (scriptRunnerEmail === file.getOwner().getEmail()) {
                file.setTrashed(true);
            }
            console.log("File: " + file.getName() + " moved to trash.");
        })
    }
}

function getNewItemsFromFolder(folder, sharedFolder = null) {

    var folders = folder.getFolders();
    var files = folder.getFiles();
    var folderList = []
    var fileList = []

    while (folders.hasNext()) {
        var folder = folders.next()

        if (sharedFolder != null && folder.getId() == sharedFolder.getId())
            continue;

        folderList.push(folder)

    }

    while (files.hasNext()) {
        fileList.push(files.next())
    }

    return { "folderList": folderList, "fileList": fileList }
}

function createNewFolder(folderName, parentFolder) {
    var folders = parentFolder.getFoldersByName(folderName);

    if (folders.hasNext()) {
        return folders.next();
    } else {
        var newFolder = parentFolder.createFolder(folderName);
        console.log("Created new folder: " + newFolder.getName());
        return newFolder;
    }
}

function moveItem(item, toFolder) {
    if (item.getId() != toFolder.getId()) {
        item.moveTo(toFolder)
        console.log(item.getName() + " moved to folder " + toFolder.getName())
    }
}

function getActiveAccountHolderEmail() {
    return Session.getActiveUser().getEmail();
}

function getConfig() {

    // The ID of the Google Doc for configuration
    var DOC_ID = "1FTgGHd7V7WGB0Ou8jxcdmAGFBKXiNS0kP8pjZRP-z-0";

    // Call the helper function to read the doc
    return getConfigFromDocTabs(DOC_ID);
}

function getConfigFromDocTabs(docId) {
    var scriptRunnerEmail = getActiveAccountHolderEmail();
    var emails = ["aamiransari92111721@gmail.com"]
    var folderName = scriptRunnerEmail.replace("@gmail.com", "");
    var deleteFolder = "Deleted";
    return {
        SHARED_FOLDER: folderName,
        TARGET_EMAILS: emails,
        SCRIPT_RUNNER_EMAIL: scriptRunnerEmail,
        DELETE_FOLDER: deleteFolder,
        MASTER_EMAILS: emails // it is assumed that this MASTER_EMAIL array contains mail ids list which are not the shared ones
    };

    try {
        var doc = DocumentApp.openById(docId);
        // Google Docs do not have "tabs". We will read the body of the document instead.
        var text = doc.getBody().getText();
    } catch (e) {
        Logger.log("❌ Error reading config document. Check ID and permissions: " + e);
        // Return a safe default configuration to prevent total failure
        return { SHARED_FOLDER: "DefaultShareToAll", TARGET_EMAILS: [] };
    }

    var lines = text.split('\n')
        .map(function (line) { return line.trim(); })
        .filter(function (line) { return line.length > 0; });

    // Assuming the first non-empty line is the Folder Name
    var folderName = lines[0] || "DefaultShareToAll";
    // Assuming all subsequent non-empty lines are the Email addresses
    var emails = lines.slice(1).filter(function (email) {
        // Simple regex check for a basic email structure
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    });

    console.log("📁 Folder Name: " + folderName);
    console.log("👥 Emails: " + emails.join(", "));

    return { SHARED_FOLDER: folderName, TARGET_EMAILS: emails };
}

function runAcceptOwnership(config) {
    var myEmailAddress = config.SCRIPT_RUNNER_EMAIL
    var myDrive = DriveApp.getRootFolder();
    var sharedFolder = myDrive.getFoldersByName(config.SHARED_FOLDER).next()
    var folderList = []
    var fileList = []
    var Items = []

    console.log("Starting automatic acceptance process for user: " + myEmailAddress);
    console.log("Folder: " + sharedFolder.getName())
    var OtherOwnerItems = listOtherOwnerItems(sharedFolder, config)


    OtherOwnerItems.folderList.forEach(innerFolder => {
        acceptOwnership(innerFolder.getId(), myEmailAddress);
    })

    OtherOwnerItems.fileList.forEach(file => {
        acceptOwnership(file.getId(), myEmailAddress);
    })
}

function acceptOwnership(item, myEmailAddress) {
    var permissionId = getPermissionIdForUser(item, myEmailAddress);

    if (!permissionId) {
        console.log("Failed to find a pending permission entry for " + myEmailAddress + " on " + item);
        console.log("Please ensure User 1's script ran successfully and you are listed as a pending owner.");
        return;
    }

    var resource = {
        'role': 'owner'
    };

    try {
        Drive.Permissions.update(resource, item, permissionId, {
            'transferOwnership': true
        });
        console.log('Ownership for item: ' + item + ' successfully accepted using ID: ' + permissionId);
        console.log('You are now the owner.');
    } catch (e) {
        console.log('Error accepting ownership. Make sure User 1 ran their script first and you have permission.');
        console.log('Error details: ' + e.message);
    }
}

function getPermissionIdForUser(item, email) {
    var permissions = Drive.Permissions.list(item);
    var perms = permissions.items;

    if (perms) {
        for (var i = 0; i < perms.length; i++) {
            if (perms[i].emailAddress === email && perms[i].pendingOwner === true) {
                console.log("Found matching permission entry with ID: " + perms[i].id);
                return perms[i].id;
            }
        }
    }
    return null;
}


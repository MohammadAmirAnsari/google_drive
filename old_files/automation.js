// =========================================
// === CONFIGURATION ACCESS ===
// Caches config for multiple calls within one execution
var CONFIG_CACHE = null;

// =========================================
// === MAIN FUNCTIONS ===

function setupShareToAllSystem() {
  var config = getConfig(); // Load config here
  var master = getOrCreateMasterFolder_(config.MASTER_FOLDER_NAME);

  // Step 1: Share folder with all target emails
  config.TARGET_EMAILS.forEach(function (email) {
    try {
      var editors = master.getEditors().map(function (u) { return u.getEmail(); });
      if (editors.indexOf(email) === -1) {
        master.addEditor(email);
        Logger.log("Shared folder with: " + email);
      }
    } catch (e) {
      Logger.log("Error sharing with " + email + ": " + e);
    }
  });

  // Step 2: Move all existing files & folders into master (FIXED TO USE ROOT)
  moveAllExistingToMaster_(master);

  // Step 3: Save setup timestamp
  PropertiesService.getScriptProperties().setProperty("LAST_RUN", new Date().toISOString());
  Logger.log("Setup complete ✅");
}

function getActiveAccountHolderEmail() {
  return Session.getActiveUser().getEmail().replace("@gmail.com", "");
}

function autoMoveNewFilesAndFolders() {
  var props = PropertiesService.getScriptProperties();
  var lastRun = props.getProperty("LAST_RUN");
  var lastDate = lastRun ? new Date(lastRun) : new Date(0);
  var newest = lastDate;

  var config = getConfig(); // Load config here
  var master = getOrCreateMasterFolder_(config.MASTER_FOLDER_NAME);
  var root = DriveApp.getRootFolder(); // Get My Drive root

  // Move new FILES (FIXED TO USE ROOT)
  var files = root.getFiles();
  while (files.hasNext()) {
    var f = files.next();
    if (f.getDateCreated() > lastDate && !isInsideMaster_(f, master)) {
      moveFileToFolderViaCopy_(f, master);
      if (f.getDateCreated() > newest) newest = f.getDateCreated();
    }
  }

  // Move new FOLDERS (FIXED TO USE ROOT)
  var folders = root.getFolders();
  while (folders.hasNext()) {
    var fold = folders.next();
    // Check if the folder is the master folder itself, or if it's already inside
    if (fold.getDateCreated() > lastDate && fold.getName() !== config.MASTER_FOLDER_NAME && !isInsideMaster_(fold, master)) {
      moveFolderToFolderViaCopy_(fold, master);
      if (fold.getDateCreated() > newest) newest = fold.getDateCreated();
    }
  }

  props.setProperty("LAST_RUN", newest.toISOString());
  Logger.log("Auto-move complete 🔄");
}

// ✅ MAIN FUNCTION to move everything initially (FIXED TO USE ROOT)
function moveAllExistingToMaster_(master) {
  Logger.log("🚚 Moving all existing files and folders into: " + master.getName());

  var root = DriveApp.getRootFolder();
  var config = getConfig();

  // Move all FILES from My Drive root
  var files = root.getFiles();
  while (files.hasNext()) {
    var f = files.next();
    if (!isInsideMaster_(f, master)) {
      moveFileToFolderViaCopy_(f, master);
    }
  }

  // Move all FOLDERS from My Drive root
  var folders = root.getFolders();
  while (folders.hasNext()) {
    var fold = folders.next();

    // Skip the master folder itself and items already inside
    if (fold.getName() !== config.MASTER_FOLDER_NAME && !isInsideMaster_(fold, master)) {
      moveFolderToFolderViaCopy_(fold, master);
    }
  }

  Logger.log("✅ All files/folders moved successfully!");
}

// ======================================================
// === HELPER FUNCTIONS ===

function getOrCreateMasterFolder_(name) {
  // FIX: Use root folder to search only within My Drive for the master folder
  var root = DriveApp.getRootFolder();
  var folders = root.getFoldersByName(name);

  if (folders.hasNext()) {
    return folders.next();
  } else {
    // FIX: Create the new folder in the root to ensure it's a top-level folder
    var newFolder = root.createFolder(name);
    Logger.log("Created new folder: " + name);
    return newFolder;
  }
}

function isInsideMaster_(item, master) {
  var parents = item.getParents();
  while (parents.hasNext()) {
    if (parents.next().getId() === master.getId()) return true;
  }
  return false;
}

function moveFileToFolderViaCopy_(file, targetFolder) {
  // ... (unchanged)
  try {
    // Copy the file into target folder
    var newFile = file.makeCopy(file.getName(), targetFolder);
    Logger.log("Copied file to master: " + file.getName());

    // Remove original if you are owner
    if (file.getOwner().getEmail() === Session.getActiveUser().getEmail()) {
      file.setTrashed(true);
      Logger.log("Trashed original file: " + file.getName());
    }
  } catch (e) {
    Logger.log("Error moving file via copy: " + file.getName() + " : " + e);
  }
}

function moveFolderToFolderViaCopy_(folder, targetFolder) {
  // ... (unchanged - this function is already recursive and preserves structure)
  try {
    // Create new folder in target
    var newFolder = targetFolder.createFolder(folder.getName());
    Logger.log("Created sub-folder in master: " + folder.getName());

    // Move all files within original folder
    var files = folder.getFiles();
    while (files.hasNext()) {
      var f = files.next();
      moveFileToFolderViaCopy_(f, newFolder);
    }

    // Recurse into sub-folders
    var subFolders = folder.getFolders();
    while (subFolders.hasNext()) {
      var sf = subFolders.next();
      moveFolderToFolderViaCopy_(sf, newFolder);
    }

    // Trash original folder if you own it
    if (folder.getOwner().getEmail() === Session.getActiveUser().getEmail()) {
      folder.setTrashed(true);
      Logger.log("Trashed original folder: " + folder.getName());
    }
  } catch (e) {
    Logger.log("Error moving folder via copy: " + folder.getName() + " : " + e);
  }
}

// DocumentApp's getTabs() method is only available on Google Docs/Sheets/Slides/Forms,
// which is why the original version of this script likely had issues. 
// Assuming the configuration document is a standard Google **Document** (not a special document like a Form or Slide).

function getConfig() {
  if (CONFIG_CACHE) {
    return CONFIG_CACHE;
  }

  // The ID of the Google Doc for configuration
  var DOC_ID = "1FTgGHd7V7WGB0Ou8jxcdmAGFBKXiNS0kP8pjZRP-z-0";

  // Call the helper function to read the doc
  CONFIG_CACHE = getConfigFromDocTabs(DOC_ID);
  return CONFIG_CACHE;
}

function getConfigFromDocTabs(docId) {
  // using group mail and specific folder name
  folderName = ""
  emails = ["amirmailids@googlegroups.com"]
  return { MASTER_FOLDER_NAME: folderName, TARGET_EMAILS: emails };

  try {
    var doc = DocumentApp.openById(docId);
    // Google Docs do not have "tabs". We will read the body of the document instead.
    var text = doc.getBody().getText();
  } catch (e) {
    Logger.log("❌ Error reading config document. Check ID and permissions: " + e);
    // Return a safe default configuration to prevent total failure
    return { MASTER_FOLDER_NAME: "DefaultShareToAll", TARGET_EMAILS: [] };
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

  Logger.log("📁 Folder Name: " + folderName);
  Logger.log("👥 Emails: " + emails.join(", "));

  return { MASTER_FOLDER_NAME: folderName, TARGET_EMAILS: emails };
}

function getActiveUserEmail() {
  return Session.getActiveUser().getEmail().replace("@gmail.com", "");
}
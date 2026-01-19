# Google Drive Automation using Google Apps Script (GAS)

## Overview

This project automates Google Drive organization and access management across multiple Google accounts using **Google Apps Script (GAS)**. A single **root account** is used to centrally manage folders and access permissions for all connected user accounts.

---

## Problem Statement

Managing files manually across multiple Google Drive accounts is time-consuming, error-prone, and difficult to scale. There is no built-in way to centrally organize and monitor content from multiple Drives under one admin account.

---

## Solution

This project solves the problem by:

* Creating a **dedicated folder** in each user’s Google Drive.
* Automatically moving all user content into that folder.
* Sharing each folder with a **root (admin) Google account**.
* Allowing centralized access and management without transferring file ownership.

---

## Key Features

* Automated folder creation for each Google account
* Centralized root account for monitoring and access
* Secure folder sharing with permission control
* Scalable architecture for multiple user accounts
* Fully automated using Google Apps Script (no external servers)

---

## Architecture

1. **Root Account**

   * Acts as the central controller
   * Receives shared access to all user folders

2. **User Accounts**

   * Each account has its own Drive folder
   * All files are organized inside that folder
   * Folder is shared with the root account

---

## Technologies Used

* Google Apps Script (GAS)
* Google Drive API
* Google Workspace

---

## Benefits

* Eliminates manual Drive organization
* Improves collaboration and visibility
* Ensures structured data storage
* Easy to maintain and extend
* Suitable for teams, organizations, and admins

---

## Use Cases

* Organization-wide Drive management
* Multi-account data consolidation
* Admin-level monitoring of user files
* Automated onboarding/offboarding workflows

---

## Future Enhancements

* Role-based access control
* Scheduled sync and audits
* Logging and reporting dashboard
* Error handling and notifications

---

## Author

Developed as a Google Workspace automation project using Google Apps Script.

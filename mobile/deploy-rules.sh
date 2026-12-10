#!/bin/bash

echo "Deploying Firestore rules..."
firebase deploy --only firestore:rules

if [ $? -eq 0 ]; then
    echo "✅ Firestore rules deployed successfully!"
    echo ""
    echo "The rules have been updated to allow center admins to:"
    echo "1. Read animals belonging to users in their center"
    echo "2. Read animal logs belonging to users in their center"
    echo ""
    echo "This fixes the permission error in the admin dashboard when getting user animal counts."
else
    echo "❌ Failed to deploy Firestore rules"
    exit 1
fi
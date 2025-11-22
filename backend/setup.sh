#!/bin/bash

# Navigate to backend directory
cd "$(dirname "$0")"

echo "Installing Ruby dependencies..."
bundle install

echo "Setting up database..."
rails db:create
rails db:migrate
rails db:seed

echo "Starting Rails server on port 3001..."
rails s -p 3001 -b 0.0.0.0

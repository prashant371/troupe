#!/bin/bash
set -e

echo "============================================="
echo "🚀 Starting Troupe EC2 Automated Setup..."
echo "============================================="

# 1. Prompt for keys securely
if [ -z "$GEMINI_API_KEY" ]; then
    echo "Please enter your Gemini API Key (starts with AQ...):"
    read -r GEMINI_API_KEY
    echo
fi

if [ -z "$JWT_SECRET" ]; then
    echo "Please enter a JWT secret (e.g. a random string, or press Enter to auto-generate):"
    read -r JWT_SECRET
    if [ -z "$JWT_SECRET" ]; then
        JWT_SECRET="jwt_sec_$(head /dev/urandom | tr -dc A-Za-z0-9 | head -c 16 || echo 'troupe_secret_2026')"
    fi
    echo
fi

# 2. Update and install Git & Docker
echo "Installing Git & Docker..."
sudo dnf update -y
sudo dnf install git docker -y

# 3. Start and enable Docker
echo "Configuring Docker service..."
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker ec2-user

# 4. Install Docker Compose
echo "Installing Docker Compose..."
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-Linux-x86_64" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 5. Clone the repository
echo "Cloning troupe codebase..."
rm -rf troupe
git clone https://github.com/prashant371/troupe.git
cd troupe

# 6. Launch the application
echo "Building and starting containers..."
export GEMINI_API_KEY
export JWT_SECRET

# Run docker-compose as sudo to ensure it works immediately without newgrp/logout
sudo /usr/local/bin/docker-compose up -d --build

echo "============================================="
echo "🎉 Setup Complete! Your app is now running live!"
echo "Open http://YOUR_EC2_PUBLIC_IP in your browser."
echo "============================================="

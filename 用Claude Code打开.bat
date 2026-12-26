@echo off
cd /d "%~dp0"
title Evolution Lab - Claude Code
claude
if errorlevel 1 pause

#!/bin/sh
# runjudges.sh <repo> <work dir>: all existing measures, one after the other
for j in aasist dnsmos utmos aes scoreq dfv2; do nice -n 10 python3 "$(dirname "$0")/judges.py" "$1" "$2" $j 2>&1 | grep -v Warn; done

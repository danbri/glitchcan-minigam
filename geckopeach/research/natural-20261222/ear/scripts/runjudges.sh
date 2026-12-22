#!/bin/sh
# runjudges.sh <repo> <work dir>: all existing measures, one after the other
for j in aasist utmos scoreq dfv2 aes dnsmos; do nice -n 10 python3 "$(dirname "$0")/judges.py" "$1" "$2" $j; done

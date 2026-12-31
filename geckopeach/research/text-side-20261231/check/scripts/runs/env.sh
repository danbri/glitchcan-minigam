export S=/tmp/claude-0/s/771556418488/scratchpad W=/tmp/claude-0/s/771556418488/scratchpad/textchk R=/home/user/wt-text-chk/geckopeach/research
export Q=$R/text-side-20261231/scripts L=$R/learned-correction-20261230/scripts C=$R/clear-words-20261231/scripts X=$R/text-side-20261231/check/scripts T=$R/text-side-20261231/check/data/texts-new.json
export WORK=$S/groups NISQA=$S/lost/nisqa/nisqa_tts.tar REF=$S/lost/ref.npz HUBERT=$S/w0/dl/hubert.bin TRACT_SO=$S/fit/tract.so OMP_WAIT_POLICY=passive OMP_NUM_THREADS=2 NT=2 OPENBLAS_NUM_THREADS=2 KOKORO_WORK=/home/user/wt-diff-dl/kokoro/ HF_HUB_OFFLINE=1
export SCOREQ=$W/scoreq.onnx DISTILL=$W/distillmos.onnx CMUDICT=$S/cmudict.orig
cd $W

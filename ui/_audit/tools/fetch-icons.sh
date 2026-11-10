#!/usr/bin/env bash
# Fetch Material Symbols + simple-icons SVGs into _tmp_icons/ (one-off, deleted after sprite generation)
set -u
MS_VER="0.48.3"
SI_VER="13.21.0"
MS="home history devices send rule settings search search_off filter_list filter_alt tune manage_search more_vert more_horiz menu close add remove check check_circle chevron_left chevron_right expand_more expand_less arrow_back arrow_forward open_in_new unfold_more unfold_less drag_indicator grid_view sort swap_vert content_copy content_paste content_cut delete edit push_pin label sell link link_off text_snippet description image photo_library folder folder_open folder_zip insert_drive_file attach_file file_present download upload save refresh restart_alt schedule today date_range calendar_month info warning error task_alt cancel visibility visibility_off notifications notifications_active sms chat chat_bubble mail code terminal data_object security lock encrypted key vpn_key shield dns lan wifi wifi_off bolt auto_awesome play_arrow pause_circle stop_circle pending progress_activity select_all done_all checklist person group device_hub hub share cloud_upload cloud_done cloud_off cloud_sync sync sync_alt smartphone laptop desktop_windows phone_iphone watch my_location public fullscreen fullscreen_exit zoom_in zoom_out navigate_before navigate_next picture_as_pdf movie audio_file video_file csv database extension functions tag bookmark star favorite palette dark_mode light_mode format_size find_in_page timer block animation blur_on layers copy_all add_circle radio_button_checked radio_button_unchecked check_box check_box_outline_blank push_pin-fill check_circle-fill info-fill warning-fill error-fill star-fill label-fill bookmark-fill"
SI="windows apple linux android wechat qq telegram chrome visualstudiocode notion figma slack discord github bilibili dingtalk feishu youtube spotify x"
fail=0
for n in $MS; do
  curl --fail -sS -o "_tmp_icons/ms/${n}.svg" "https://cdn.jsdelivr.net/npm/@material-symbols/svg-400@${MS_VER}/outlined/${n}.svg" || { echo "MS FAIL: ${n}"; fail=1; rm -f "_tmp_icons/ms/${n}.svg"; }
done
for n in $SI; do
  curl --fail -sS -o "_tmp_icons/si/${n}.svg" "https://cdn.jsdelivr.net/npm/simple-icons@${SI_VER}/icons/${n}.svg" || { echo "SI FAIL: ${n}"; fail=1; rm -f "_tmp_icons/si/${n}.svg"; }
done
echo "MS count: $(ls _tmp_icons/ms | wc -l) / SI count: $(ls _tmp_icons/si | wc -l)"
exit $fail

// Ported from client/UI/moveTooltip.js (TYPESCRIPT_CLIENT_LOG.md, batch 44), game page. The top-level
// `var moveTooltipHTML` was a global (published by the loader, read back through window as legacy's bare read did);
// the IIFE only registered a jQuery ready handler: registerMoveTooltipBootstrap().

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

//Styled by .fv-movetooltip in tactical.css (EXTENDED_TURNS_PLAN.md §4.6); only the position is set here.
export const moveTooltipHTML = `
    <div id="movetooltip" class="movementTypeContainer fv-movetooltip">
        <span class="movementType">Roll</span>
    </div>
`;

// What loading client/UI/moveTooltip.js did besides the global: its IIFE's jQuery ready handler.
export function registerMoveTooltipBootstrap(): void {
    // Movement tooltip (movetooltip) functionality
    window.jQuery(function() {
        window.jQuery(".movement-icon").hover(function() {
            // On hover, display the tooltip with the movement name
            let movementType = window.jQuery(this).data('movement-type');
            //ts-client-fixes: a mouseenter with no mouseleave before it (the icon hidden under the pointer) left the
            //old tooltip on screen and stacked a second #movetooltip, of which mouseleave removed only one.
            window.jQuery("#movetooltip").remove();
            let tooltip = window.jQuery(window.moveTooltipHTML);
    		let iconId = window.jQuery(this).attr("id");
            tooltip.find(".movementType").text(movementType);

			// Check if either of the active pivot icons (Stop Pivoting) is visible
			if ((window.jQuery("#pivotLeftActive").is(":visible") || window.jQuery("#pivotRightActive").is(":visible")) &&  (iconId === "pivotleft" || iconId === "pivotright")) {
			    // If either active pivot icon is visible, show "Stop Pivoting"
			    tooltip.find(".movementType").text("Stop Pivoting");
			}else if ((window.jQuery("#rollActive").is(":visible")) &&  (iconId === "roll")) {
			    // If either active roll icon is visible, show "Stop Rolling"
			    tooltip.find(".movementType").text("Stop Rolling");
			}else {
			    // Otherwise, show the regular movement type
			    tooltip.find(".movementType").text(movementType); // Default movement type
			}

            // Set tooltip position
            tooltip.css({
                "top": (window.jQuery(this).offset() as JQuery.Coordinates).top - 30 + "px",  // Positioning slightly above the icon
                "left": (window.jQuery(this).offset() as JQuery.Coordinates).left + "px"
            }).appendTo('body').fadeIn();

        }, function() {
            // Remove the tooltip when mouse leaves
            window.jQuery("#movetooltip").remove();
        });

        // Optional: Adjust tooltip position dynamically when moving mouse over the icon
        window.jQuery(".movement-icon").mousemove(function(event) {
            window.jQuery("#movetooltip").css({
                "top": event.pageY - 30 + "px",
                "left": event.pageX + "px"
            });
        });
    });
}

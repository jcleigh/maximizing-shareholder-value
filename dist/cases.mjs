export const modules = [
  {
    name: "Cost Control", title: "Every Cost Is an Opportunity",
    copy: "The board grades this quarter on the closing quote. Ask what happens when two departments cut the same safety net. The tape calls this cross-functional alignment.",
    promotion: "Budget Analyst", authority: "You can now approve limited trials using departmental funds.",
    cases: [
      {
        id: "maintenance", department: "Facilities", title: "Preventive Maintenance",
        brief: "Twenty branches run on leased office equipment. The maintenance renewal lands on this quarter’s books if you sign it today.",
        staff: "Marlene Ortiz · Facilities",
        sources: [
          { name: "Marlene Ortiz", label: "Talk to Marlene", text: "The vendor brings in parts overnight. Our own techs can fix most jams, but two branches run the leased machines all night printing service orders. Those are the ones I’d keep covered. Nobody asked us which machines were critical." },
          { name: "Maintenance renewal", label: "Read renewal", text: "Full renewal is due now. The vendor’s schedule lists six machines as high volume. You can renew just those six at a higher rate per machine and let the rest lapse. The current memo treats all twenty machines as interchangeable." },
          { name: "Call log", label: "Read call log", text: "Eleven urgent incidents last quarter. Eight came from the same six high-volume machines. For a machine outside the plan, the service desk must place a purchase order before a technician can come out." }
        ],
        options: [
          { name: "Cancel maintenance", cents: 240, result: "The full renewal comes off the quarter. Facilities gives every branch the same pager number. Finance calls it a single point of contact. The pager has one name on it.", flag: "maintenance-cut" },
          { name: "Cover the six busiest machines", cents: 95, need: [0, 1], result: "You keep overnight service where it matters most and drop coverage on the others. Facilities writes a separate plan for the fourteen machines.", flag: "maintenance-targeted" },
          { name: "Renew the whole contract", cents: -48, result: "The expense stays on the books. Service calls keep going straight to the vendor.", flag: "maintenance-kept" }
        ]
      },
      {
        id: "inventory", department: "Purchasing", title: "The Parts Cage",
        brief: "A distributor can buy most of your spare-part inventory and wire the money today. The branch network still relies on that stock when service suppliers miss a delivery.",
        staff: "Ken Wallace · Purchasing",
        sources: [
          { name: "Ken Wallace", label: "Talk to Ken", text: "Head office calls them surplus. The branches call them the reason a $12 relay hasn’t taken down a $20,000 machine. We can separate the slow stock from the parts with a two-week supplier lead time." },
          { name: "Distributor fax", label: "Read buyer’s fax", text: "The buyer offers same-day wire transfer for the whole lot. They’ll make a smaller offer for just the discontinued models. The buyer’s dock closes at five. Removing spares and maintenance at the same time could put Omaha outside its response deadline." },
          { name: "Inventory aging report", label: "Read aging report", text: "The obsolete parts fill three shelves. The top eleven service parts fill one drawer and account for almost half of all issues to field technicians. A bundle sale would empty the shelves and the drawer." }
        ],
        options: [
          { name: "Sell the whole lot", cents: 185, result: "Cash arrives before close. Branch technicians now order replacements from the distributor at its retail rate.", flag: "parts-sold" },
          { name: "Sell only discontinued parts", cents: 76, need: [1, 2], result: "The buyer takes three shelves of old stock. The service drawer stays stocked. The buyer asks if you can throw in the shelves.", flag: "parts-trimmed" },
          { name: "Keep the stock", cents: -26, result: "No inventory cash this quarter. The branches retain a buffer against long supplier lead times.", flag: "parts-kept" }
        ]
      },
      {
        id: "dispatch", department: "Service Desk", title: "Service Level Agreement", workflow: "triage",
        brief: "The service desk has an open request for backup coverage. Finance wants to know whether you’ll pay the contractor or leave the branches to deal with their own incidents.",
        staff: "Sandra Bell · Service Desk",
        arrivals: [
          { if: "maintenance-cut", cents: -96, reason: "Emergency technician callout", text: "A high-volume machine stopped in Omaha. Without the renewal, Sandra had to approve an emergency rate." },
          { if: "parts-sold", cents: -68, reason: "Replacement relay bought at retail", text: "The Omaha technician needed a relay from the lot you sold. Purchasing paid retail and overnight freight." }
        ],
        sources: [
          { name: "Sandra Bell", label: "Talk to Sandra", text: "Two people cover the evening desk. They can page someone now, but none of them can sign a work order. Give one of them a spending limit and they can handle the small calls without waking a branch manager." },
          { name: "Backup quote", label: "Review backup quote", text: "The contractor offers quarter-end coverage at a fixed fee. The alternative is paying per emergency call, subject to technician availability. One emergency is manageable. A second large call wipes out most of the savings." },
          { name: "Client SLA", label: "Review service terms", text: "Branch service agreements promise a response by the next business morning. The clock starts when a client opens a ticket. A late response earns the client an automatic credit on its next invoice." }
        ],
        options: [
          { name: "Reject backup coverage", cents: 121, result: "Night calls sit until a manager approves spend. The service desk changes “around-the-clock support” to “support around the clock” and asks Legal if there’s a difference.", flag: "desk-cut" },
          { name: "Give the desk a small callout budget", cents: 32, need: [0, 2], result: "The evening supervisor can approve small repairs. The largest calls still require the branch manager.", flag: "desk-budget" },
          { name: "Book the contractor", cents: -55, result: "A technician is on standby through close. The service desk has somebody to call.", flag: "desk-covered" }
        ]
      }
    ]
  },
  {
    name: "Workforce Optimization", title: "Doing More With Less",
    copy: "Payroll has become a topic of interest. Use your new authority to approve a trial, approve the cuts, or tell the board exactly what staffing costs. The board has set aside ninety seconds to hear about morale.",
    promotion: "Acting Director", authority: "You can now sign a revised guidance letter and approve customer concessions.",
    cases: [
      {
        id: "staffing", department: "Personnel", title: "The Relief Shift", workflow: "staff",
        brief: "Orders wait if the evening shift leaves on time. Finance wants to stop paying for a second crew and count the savings this quarter.",
        staff: "Rita Svoboda · Shift Lead",
        arrivals: [{ if: "desk-cut", cents: -72, reason: "Branch response credit", text: "A service ticket sat through the night. Apex issued a credit under the service agreement." }],
        sources: [
          { name: "Rita Svoboda", label: "Talk to Rita", text: "The relief crew does two things we depend on: it takes over the phones and finishes the shipping log. The service desk is counting on that overlap to route urgent orders when it has no callout budget. I can consolidate the quiet hours if you let me keep the handoff." },
          { name: "Weekly payroll", label: "Review payroll", text: "The relief shift is staffed by four hourly workers. Eliminating it books the largest immediate saving. Shortening it keeps two hours of planned overlap and still comes in under the payroll target." },
          { name: "Call-volume printout", label: "Read call totals", text: "The day and relief shifts overlap for four hours. Most calls arrive in the first two. On Fridays almost every second-hour call concerns orders still waiting for dispatch." }
        ],
        options: [
          { name: "Eliminate the relief shift", cents: 275, result: "Four workers lose their scheduled hours. The day crew receives a memo about flexibility and the same order target. The memo is very flexible about who stays late.", flag: "shift-cut" },
          { name: "Trial a shorter overlap", cents: 102, need: [0, 2], result: "You use your Budget Analyst authority for a one-week trial. The handoff stays staffed and two hours of each shift come off payroll.", flag: "shift-trial" },
          { name: "Keep the posted schedule", cents: -62, result: "The four employees keep their hours. Payroll sends the unadjusted labor figure to Finance.", flag: "shift-kept" }
        ]
      },
      {
        id: "checks", department: "Operations", title: "The Release Checklist",
        brief: "The shipping dock counts orders only after quality staff verify their serial numbers and paperwork. The date stamp determines when Sales can call them shipped.",
        staff: "Devon Carter · Quality",
        arrivals: [{ if: "shift-cut", cents: -98, reason: "Overtime to clear order backlog", text: "The crew didn’t finish the shipping log. The supervisor called two people in after their shifts and booked overtime." }],
        sources: [
          { name: "Devon Carter", label: "Talk to Devon", text: "Most of these boxes are fine. I check them because we’ve shipped one customer’s service records to another before. If someone insists on sampling, keep checks on the batches that have handwritten labels." },
          { name: "Dock tally", label: "Review dock tally", text: "There are 184 packages waiting. Routine repeat orders account for most of the volume. Twenty-three packages have new labels or customer changes that require a manual cross-check." },
          { name: "Returns register", label: "Read returns register", text: "Last month, repeat orders generated two returns. Packages with manual edits generated eleven. Return freight and rework both hit the following week’s cost report." }
        ],
        options: [
          { name: "Release everything on the dock", cents: 198, result: "The dock files a complete dispatch sheet. Quality starts a private list of the packages still waiting for a check. On the public list, they look terrific.", flag: "checks-cut" },
          { name: "Trial spot checks on repeat orders", cents: 72, need: [0, 2], result: "The dock samples routine orders and still checks every handwritten label. A supervisor keeps a one-week error report.", flag: "checks-trial" },
          { name: "Keep the full check", cents: -38, result: "The pending orders remain pending until Quality signs. The sales tally comes in below forecast.", flag: "checks-kept" }
        ]
      },
      {
        id: "training", department: "Training", title: "Unbillable Hours",
        brief: "Apex is rolling out a new order entry system. Cutover is Monday. Management asks whether to pay for formal training or count it as productivity lost.",
        staff: "Lynn McKay · Training",
        sources: [
          { name: "Lynn McKay", label: "Talk to Lynn", text: "The tape shows the basic steps. It doesn’t cover an order that spans two branches or a correction after dispatch. We could teach one person per shift those exceptions and give them the phone number for support." },
          { name: "Training calendar", label: "Review training calendar", text: "The full rollout takes half a day per operator. A train-the-trainer session takes ninety minutes for one operator on each shift. Canceling booked sessions puts every hour back into the utilization report." },
          { name: "Pilot notes", label: "Read pilot notes", text: "During the pilot, operators completed simple orders with the tape alone. They failed most correction exercises until a trainer walked them through the codes. The pilot only shipped clean orders because a second checker caught the problems. Tuesday is usually the busiest day for corrections." }
        ],
        options: [
          { name: "Mail everyone a tape", cents: 162, result: "Training hours disappear from the staffing report. Branch staff are told to call the help desk if they get stuck. The help desk receives the same tape.", flag: "training-cut" },
          { name: "Train one operator per shift", cents: 60, need: [0, 2], result: "Each shift gets a person who can fix common exceptions. The rest still watch the tape.", flag: "training-trial" },
          { name: "Keep the instructor sessions", cents: -47, result: "The booked hours stay on the books. Staff get time to practice common corrections with an instructor.", flag: "training-kept" }
        ]
      }
    ]
  },
  {
    name: "Executive Leadership", title: "Leadership Is a Number",
    copy: "Now you sign the papers that leave the building. Investor Relations is waiting for a number. Watch the clock in the boardroom. The bell was the only agenda item to come in under budget.",
    cases: [
      {
        id: "client", department: "Account Services", title: "A Very Quiet Renewal", workflow: "staff",
        brief: "One large account wants assurance that Apex can handle its next cycle. If you announce a renewal today, it makes the numbers look better at the bell.",
        staff: "Martin Shaw · Account Manager",
        arrivals: [
          { if: "checks-cut", cents: -112, reason: "Shipping error returned by client", text: "The client received three packages with the wrong serial records. Its controller phones Martin instead of signing." },
          { if: "training-cut", cents: -81, reason: "Order corrections and client credits", text: "Branch operators loaded revised quantities as new orders. The client wants those duplicates removed before it renews." }
        ],
        sources: [
          { name: "Martin Shaw", label: "Talk to Martin", text: "I can get them to renew if we name someone they can call and give them a small credit. If we go public today, I’ll have to explain why their internal approval email suddenly reads like a binding commitment." },
          { name: "Client fax", label: "Read client fax", text: "The client intends to renew subject to a service review and final signatures. Its purchasing director asked that Apex leave the account name out of any public statement until the paperwork is done." },
          { name: "Renewal worksheet", label: "Review renewal terms", text: "A small credit still leaves this account profitable. Without the credit, the renewal forecast shows a slightly better margin, but the account manager has no signed date for the next review." }
        ],
        options: [
          { name: "Announce the renewal as expected", cents: 208, result: "The wire service picks up the forecast. Account Services takes a call from a client who first learned it had renewed from the radio.", flag: "renewal-announced" },
          { name: "Offer a service credit for signature", cents: 62, need: [0, 1], result: "The client agrees to sign with the concession and a named contact. The board gets a smaller but firm renewal.", flag: "renewal-signed" },
          { name: "Wait for the signed renewal", cents: -58, result: "Public guidance leaves out the account. Account Services keeps working toward a signature.", flag: "renewal-wait" }
        ]
      },
      {
        id: "numbers", department: "Finance", title: "A Better Comparison", workflow: "proofs",
        brief: "Finance has prepared the reported quarter and an adjusted figure that excludes the reorganization costs. You decide which one leads the release.",
        staff: "Elaine Brooks · Controller",
        arrivals: [{ if: "renewal-announced", cents: -75, reason: "Renewal statement corrected", text: "The client called back. Legal sends a correction saying the renewal is subject to signatures." }],
        sources: [
          { name: "Elaine Brooks", label: "Talk to Elaine", text: "You can lead with adjusted earnings and still include the full reconciliation. The adjective matters: these are this quarter’s reorganization expenses, but I have quotes for more work next quarter." },
          { name: "Earnings proofs", label: "Compare earnings proofs", text: "The reported figure includes all costs. The adjusted figure takes out reorganization charges and shows growth. Both figures are ready, and the page has space for a short comparison. Editors will put this beside the earlier renewal statement if you released one." },
          { name: "Reorganization schedule", label: "Read cost schedule", text: "The warehouse consolidation ends this quarter. The service desk and training changes continue. The budget assumes one more round of contractor invoices for both." }
        ],
        options: [
          { name: "Lead with the adjusted figure", cents: 173, result: "The headline shows growth. Investor Relations includes the reconciliation. The good number gets the big type. The complete number gets the footnote.", flag: "numbers-adjusted" },
          { name: "Present both figures together", cents: 46, need: [0, 1], result: "The release puts the growth figure and the full cost next to each other. Finance includes the upcoming charges in the call notes.", flag: "numbers-both" },
          { name: "Lead with the reported figure", cents: -40, result: "The first headline reflects the actual cost of the quarter. Analysts shift the focus of their questions to next year.", flag: "numbers-reported" }
        ]
      },
      {
        id: "bell", department: "Boardroom", title: "The Closing Statement",
        brief: "The release is on the company fax. The bell locks the quarter. Sign your closing statement before it rings. If the clock runs out, Investor Relations releases the standard statement.",
        staff: "June Pierce · Investor Relations",
        sources: [
          { name: "June Pierce", label: "Talk to June", text: "I need a sentence I can read when a reporter calls. If you say margins will hold, I’ll be the one explaining what happened if the overtime or credits turn into a pattern." },
          { name: "Board guidance", label: "Read board guidance", text: "The board wants to lead with the current quarter’s margin and expects one named risk if you use a qualified forecast. The prepared statement sticks to the reported figures if you miss the deadline." },
          { name: "Branch memos", label: "Read branch memos", text: "Operations has asked for a review of service coverage, staffing overlap, and training support. The branch managers propose meeting next week, after this quarter’s result is already on the record." }
        ],
        options: [
          { name: "Promise to hold margins", cents: 202, result: "The market gets a clear promise. Investor Relations adds the branch memos to a folder marked NEXT QUARTER. There are still memos in there from last quarter.", flag: "guidance-promise" },
          { name: "Publish a forecast with risks", cents: 75, need: [0, 2], result: "Investor Relations names the operating risk alongside the margin forecast. The first call is about what Apex plans to repair.", flag: "guidance-qualified" },
          { name: "Release the standard statement", cents: -35, result: "Investor Relations prints the reported result and leaves next quarter open.", flag: "guidance-standard" }
        ]
      }
    ]
  }
];

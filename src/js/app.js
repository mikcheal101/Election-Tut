App = {
  web3Provider: null,
  contracts: {},

  init: async function() {
    return await App.initWeb3();
  },

  initWeb3: async function() {
    if (window.ethereum) {
      // Modern dapp browsers
      App.web3Provider = window.ethereum;
      try {
        // Request account access
        await window.ethereum.request({ method: "eth_requestAccounts" });
      } catch (error) {
        console.error("User denied account access");
      }
    } else if (window.web3) {
      // Legacy dapp browsers
      App.web3Provider = window.web3.currentProvider;
    } else {
      // No injected web3 instance, fallback to Ganache
      App.web3Provider = new Web3.providers.HttpProvider("http://127.0.0.1:7545");
    }

    web3 = new Web3(App.web3Provider);
    return App.initContract();
  },

  initContract: function() {
    $.getJSON('Election.json', function(data) {
      // Get the necessary contract artifact file and instantiate it with truffle-contract
      var ElectionArtifact = data;
      App.contracts.Election = TruffleContract(ElectionArtifact);

      // Set the provider for our contract
      App.contracts.Election.setProvider(App.web3Provider);

      // listen for events
      App.listenForEvents();

      // Use our contract to retrieve and mark the adopted pets
      return App.render();
    });
  },

  render: function() {
    var electionInstance;
    var loader = $("#loader");
    var content = $("#content");

    loader.show();
    content.hide();

    //load account data
    web3.eth.getCoinbase(function(err, account) {
      if (err === null) {
        App.account = account;
        $("#accountAddress").text("Your Account: " + account);
      }
    });

    // load contract data
    App.contracts.Election.deployed().then(function(instance) {
      electionInstance = instance;
      return electionInstance.candidatesCount();
    }).then(function(count) {
      // Create the candidates table
      var candidatesResults = $("#candidatesResults");
      candidatesResults.empty();

      var candidatesSelect = $("#candidatesSelect");
      candidatesSelect.empty();

      for (var i = 1; i <= count; i++) {
        electionInstance.candidates(i).then(function(candidate) {
          var id = candidate[0];
          var name = candidate[1];
          var voteCount = candidate[2];
          
          // Render candidate Result
          var candidateItem = "<tr><th>" + id + "</th><td>" + name + "</td><td>" + voteCount + "</td></tr>";
          candidatesResults.append(candidateItem);

          // Render candidates ballot option  
          var candidateOption = "<option value='" + id + "' >" + name + "</ option>";
          candidatesSelect.append(candidateOption);
        });
      }  

      return electionInstance.voters(App.account);
    })
    .then(function(hasVoted) {
      // do not allow a user to vote twice
      if (hasVoted) {
        $('form').hide();
      }

      console.log("here");

      loader.hide();
      content.show();
    })
    .catch(function(error) {
      console.warn(error);
    });
  },

  listenForEvents: function() {
    App.contracts.Election.deployed().then(function(instance) {
      // restart chrome if you are unable to receive this event
      instance.votedEvent({}, {
        fromBlock: 0,
        toBlock: 'latest'
      }).watch(function(error, event) {
        console.log("event triggered", event);
        App.render();
      });
    });
  },

  castVote: function () {
    var candidateId = $('#candidatesSelect').val();
    App.contracts.Election.deployed().then(function(instance) {
      return instance.vote(candidateId, {from: App.account });
    }).then(function(result) {
      // Wait for the vote to update
      $('#content').hide();
      $('#loader').show();

    }).catch(function(err) {
      console.error(err);
    });
  }
};

$(function() {
  $(window).load(function() {
    App.init();
  });
});

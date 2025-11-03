pragma solidity >= 0.4.22 <0.8.0;

contract Election {
    // Model a Candidate
    struct Candidate {
        uint id;
        string name;
        uint voteCount;
    }

    // store accounts that have voted
    mapping(address => bool) public voters;

    // Fetch Candidate
    mapping(uint => Candidate) public candidates;

    // Store candidates count
    uint public candidatesCount;

    // Constructor
    constructor () public {
        addCandidate("Moses");
        addCandidate("Manasseh");
    }

    // Store Candidates
    function addCandidate (string memory _name) private {
        candidatesCount++;
        candidates[candidatesCount] = Candidate(candidatesCount, _name, 0);
    }

    // Vote for candidate
    function vote (uint _candidateId) public {
        // Check if candidate exists
        require(_candidateId > 0 && _candidateId <= candidatesCount);

        // require that they have not voted before
        require(!voters[msg.sender]);

        // record that voter has voted
        voters[msg.sender] = true;

        // Increment vote count
        candidates[_candidateId].voteCount++;

        // trigger voted event
        emit votedEvent(_candidateId);
    }

    // voted event to emit
    event votedEvent (
        uint indexed _candidateId
    );
}